import type { Sample } from './types';

/** Alternativa em GPX para destinos que aceitam GPX com horários (Insta360 App e Studio). */

const SEMI_TO_DEG = 180 / 2 ** 31;
const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** ISO 8601 em UTC, sem milissegundos quando são zero. */
export const gpxTime = (ms: number) => new Date(ms).toISOString().replace('.000Z', 'Z');

export type GpxField = 'ele' | 'hr' | 'cad' | 'atemp';

export interface GpxInput {
  name: string;
  sport?: string;
  creator: string;
  description: string;
  /** Início do clipe (instante UTC no relógio da câmera). */
  startMs: number;
  /** Amostras da janela, na referência da atividade. */
  samples: Sample[];
  /** Ajuste aplicado aos horários (câmera − atividade), em ms. */
  deltaMs: number;
}

export interface GpxResult { xml: string; pointCount: number; fields: GpxField[] }

/** Monta o GPX 1.1 do trecho. Só entram amostras com posição; nada é interpolado. Retorna null sem GPS. */
export function buildGpx(inp: GpxInput): GpxResult | null {
  const pts = inp.samples.filter((s) => s.lat !== undefined && s.lon !== undefined
    && Math.abs(s.lat * SEMI_TO_DEG) <= 90 && Math.abs(s.lon * SEMI_TO_DEG) <= 180);
  if (!pts.length) return null;
  const fields = new Set<GpxField>();
  const lines: string[] = [];
  let lastT = -Infinity;
  for (const s of pts) {
    const t = s.t + inp.deltaMs;
    if (t <= lastT) continue; // horários estritamente crescentes
    lastT = t;
    const lat = (s.lat! * SEMI_TO_DEG).toFixed(7);
    const lon = (s.lon! * SEMI_TO_DEG).toFixed(7);
    let body = '';
    if (s.alt !== undefined) { body += `<ele>${s.alt.toFixed(1)}</ele>`; fields.add('ele'); }
    body += `<time>${gpxTime(t)}</time>`;
    // TrackPointExtension v1, na ordem do esquema: atemp, hr, cad
    let ext = '';
    if (s.temp !== undefined) { ext += `<gpxtpx:atemp>${Math.round(s.temp)}</gpxtpx:atemp>`; fields.add('atemp'); }
    if (s.hr !== undefined) { ext += `<gpxtpx:hr>${Math.min(255, Math.max(0, Math.round(s.hr)))}</gpxtpx:hr>`; fields.add('hr'); }
    if (s.cad !== undefined) { ext += `<gpxtpx:cad>${Math.min(254, Math.max(0, Math.round(s.cad + (s.fcad ?? 0))))}</gpxtpx:cad>`; fields.add('cad'); }
    if (ext) body += `<extensions><gpxtpx:TrackPointExtension>${ext}</gpxtpx:TrackPointExtension></extensions>`;
    lines.push(`      <trkpt lat="${lat}" lon="${lon}">${body}</trkpt>`);
  }
  const type = inp.sport && /^[a-z_]+$/i.test(inp.sport) ? `\n    <type>${esc(inp.sport)}</type>` : '';
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="${esc(inp.creator)}" xmlns="http://www.topografix.com/GPX/1/1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:gpxtpx="http://www.garmin.com/xmlschemas/TrackPointExtension/v1" xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd http://www.garmin.com/xmlschemas/TrackPointExtension/v1 http://www8.garmin.com/xmlschemas/TrackPointExtensionv1.xsd">
  <metadata>
    <name>${esc(inp.name)}</name>
    <desc>${esc(inp.description)}</desc>
    <time>${gpxTime(Math.floor(inp.startMs / 1000) * 1000)}</time>
  </metadata>
  <trk>
    <name>${esc(inp.name)}</name>${type}
    <trkseg>
${lines.join('\n')}
    </trkseg>
  </trk>
</gpx>
`;
  return { xml, pointCount: lines.length, fields: (['ele', 'hr', 'cad', 'atemp'] as GpxField[]).filter((f) => fields.has(f)) };
}
