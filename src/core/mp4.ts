import { t } from '../i18n';
// Leitor progressivo de metadados MP4/MOV/INSV: lê apenas cabeçalhos de caixas via Blob.slice,
// sem carregar o vídeo inteiro (RF03, RNF03).

export interface Mp4Meta {
  ok: boolean;
  error?: string;
  durationS?: number;
  creationRaw?: number; // segundos desde 1904 (valor bruto do contêiner)
  creationNaiveMs?: number; // creation_time lido como se fosse UTC
  majorBrand?: string;
  videoCodec?: string;
  width?: number;
  height?: number;
  fps?: number;
  encoder?: string;
  bytesRead: number;
}

const MAC_EPOCH_OFFSET_S = 2082844800; // 1904-01-01 → 1970-01-01
const CONTAINER_BOXES = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl', 'udta', 'edts']);

interface Reader { size: number; read(off: number, len: number): Promise<DataView>; bytesRead: number }

export function blobReader(blob: Blob): Reader {
  const r: Reader = {
    size: blob.size,
    bytesRead: 0,
    async read(off, len) {
      const end = Math.min(blob.size, off + len);
      const buf = await blob.slice(off, end).arrayBuffer();
      r.bytesRead += buf.byteLength;
      return new DataView(buf);
    },
  };
  return r;
}

const fourcc = (dv: DataView, o: number) => String.fromCharCode(dv.getUint8(o), dv.getUint8(o + 1), dv.getUint8(o + 2), dv.getUint8(o + 3));
const u64 = (dv: DataView, o: number) => dv.getUint32(o) * 2 ** 32 + dv.getUint32(o + 4);

interface Box { type: string; start: number; headerSize: number; size: number }

async function readBoxHeader(r: Reader, off: number, limit: number): Promise<Box | null> {
  if (off + 8 > limit) return null;
  const dv = await r.read(off, 16);
  if (dv.byteLength < 8) return null;
  let size = dv.getUint32(0);
  const type = fourcc(dv, 4);
  let headerSize = 8;
  if (size === 1) { if (dv.byteLength < 16) return null; size = u64(dv, 8); headerSize = 16; }
  else if (size === 0) size = limit - off;
  if (size < headerSize || off + size > limit + 8) return null;
  return { type, start: off, headerSize, size: Math.min(size, limit - off) };
}

export async function readMp4Meta(blob: Blob): Promise<Mp4Meta> {
  const r = blobReader(blob);
  const meta: Mp4Meta = { ok: false, bytesRead: 0 };
  let foundMoov = false;
  let trackHandler = '';
  let trackTimescale = 0, trackDuration = 0;
  let videoTimescale = 0, videoDuration = 0, videoSamples = 0;

  async function walk(start: number, end: number, depth: number, inMeta = false): Promise<void> {
    let off = start;
    let guard = 0;
    while (off < end && guard++ < 4096) {
      const b = await readBoxHeader(r, off, end);
      if (!b) break;
      const body = b.start + b.headerSize;
      const bodyLen = b.size - b.headerSize;
      if (depth === 0 && b.type === 'ftyp') {
        const dv = await r.read(body, 4); meta.majorBrand = fourcc(dv, 0).trim();
      } else if (b.type === 'moov') {
        foundMoov = true; await walk(body, b.start + b.size, depth + 1);
      } else if (b.type === 'trak') {
        trackHandler = ''; trackTimescale = 0; trackDuration = 0;
        await walk(body, b.start + b.size, depth + 1);
      } else if (CONTAINER_BOXES.has(b.type) && depth < 8) {
        await walk(body, b.start + b.size, depth + 1, inMeta);
      } else if (b.type === 'meta' && depth < 8) {
        const dv = await r.read(body, 4);
        const skip = dv.byteLength === 4 && dv.getUint32(0) === 0 ? 4 : 0;
        await walk(body + skip, b.start + b.size, depth + 1, true);
      } else if (b.type === 'ilst' && depth < 8) {
        await walk(body, b.start + b.size, depth + 1, true);
      } else if (b.type === 'mvhd') {
        const dv = await r.read(body, Math.min(bodyLen, 32));
        const v = dv.getUint8(0);
        let creation: number, timescale: number, duration: number;
        if (v === 1) { creation = u64(dv, 4); timescale = dv.getUint32(20); duration = u64(dv, 24); }
        else { creation = dv.getUint32(4); timescale = dv.getUint32(12); duration = dv.getUint32(16); }
        if (timescale > 0) meta.durationS = duration / timescale;
        if (creation > 0) { meta.creationRaw = creation; meta.creationNaiveMs = (creation - MAC_EPOCH_OFFSET_S) * 1000; }
      } else if (b.type === 'mdhd') {
        const dv = await r.read(body, Math.min(bodyLen, 32));
        const v = dv.getUint8(0);
        if (v === 1) { trackTimescale = dv.getUint32(20); trackDuration = u64(dv, 24); }
        else { trackTimescale = dv.getUint32(12); trackDuration = dv.getUint32(16); }
      } else if (b.type === 'hdlr' && !inMeta) {
        const dv = await r.read(body, 12); trackHandler = fourcc(dv, 8);
        if (trackHandler === 'vide' && trackTimescale && !videoTimescale) { videoTimescale = trackTimescale; videoDuration = trackDuration; }
      } else if (b.type === 'tkhd') {
        const dv = await r.read(body, Math.min(bodyLen, 92));
        const v = dv.getUint8(0);
        const o = v === 1 ? 88 : 76;
        if (dv.byteLength >= o + 8) {
          const w = dv.getUint32(o) / 65536, h = dv.getUint32(o + 4) / 65536;
          if (w > 0 && h > 0 && !meta.width) { meta.width = Math.round(w); meta.height = Math.round(h); }
        }
      } else if (b.type === 'stsd' && trackHandler === 'vide' && !meta.videoCodec) {
        const dv = await r.read(body, 16); meta.videoCodec = fourcc(dv, 12);
      } else if (b.type === 'stts' && trackHandler === 'vide' && !videoSamples) {
        const dv = await r.read(body, Math.min(bodyLen, 8 + 8 * 64));
        const n = dv.getUint32(4); let total = 0;
        for (let i = 0; i < n && 8 + i * 8 + 8 <= dv.byteLength; i++) total += dv.getUint32(8 + i * 8);
        videoSamples = total;
      } else if ((b.type === '©too' || b.type === '©too' || b.type === 'encd') && bodyLen < 512) {
        const dv = await r.read(body, bodyLen);
        const txt = new TextDecoder().decode(new Uint8Array(dv.buffer)).replace(/[^\x20-\x7e]/g, '').trim();
        if (txt) meta.encoder = txt.replace(/^data/, '');
      }
      off = b.start + b.size;
    }
  }

  try {
    await walk(0, r.size, 0);
    if (videoSamples && videoTimescale && videoDuration) meta.fps = Math.round((videoSamples / (videoDuration / videoTimescale)) * 100) / 100;
    meta.ok = foundMoov && meta.durationS !== undefined && meta.durationS > 0;
    if (!meta.ok) meta.error = foundMoov ? t('Duração não encontrada no contêiner.') : t('Estrutura MP4 não encontrada (moov ausente).');
  } catch (e) {
    meta.ok = false; meta.error = t('Falha ao ler o contêiner: {msg}', { msg: (e as Error).message });
  }
  meta.bytesRead = r.bytesRead;
  return meta;
}
