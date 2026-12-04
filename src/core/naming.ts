// Reconhece nomes de arquivos de câmeras e agrupa os arquivos de uma mesma captura.
import type { WallClock } from './time';
import { t } from '../i18n';

export type Brand = 'dji' | 'insta360' | 'other';
export type FileRole = 'principal' | 'lente-secundaria' | 'previa';

export interface ParsedName {
  brand: Brand;
  groupKey: string;
  role: FileRole;
  roleLabel: string;
  ext: string;
  wall?: WallClock; // horário sugerido pelo nome (relógio da câmera, sem fuso)
  seq?: string;
  lens?: string;
}

const extOf = (n: string) => (n.match(/\.([^.]+)$/)?.[1] ?? '').toLowerCase();

function wallFrom(date: string, time: string): WallClock | undefined {
  const w = { y: +date.slice(0, 4), mo: +date.slice(4, 6), d: +date.slice(6, 8), h: +time.slice(0, 2), mi: +time.slice(2, 4), s: +time.slice(4, 6) };
  if (w.mo < 1 || w.mo > 12 || w.d < 1 || w.d > 31 || w.h > 23 || w.mi > 59 || w.s > 59) return undefined;
  return w;
}

export function parseCameraName(name: string): ParsedName {
  const ext = extOf(name);
  // Insta360: VID_20261128_114126_00_001.insv, LRV_20261128_114126_01_001.lrv, PRO_VID_..., VID_..._10_001.insv
  const ins = /^(PRO_)?(VID|LRV|IMG)_(\d{8})_(\d{6})_(\d{2})_(\d{3})/i.exec(name);
  if (ins) {
    const [, , kind, date, time, lens, seq] = ins;
    const isPreview = kind.toUpperCase() === 'LRV' || ext === 'lrv';
    const secondary = !isPreview && lens !== '00';
    return {
      brand: 'insta360', ext, seq, lens,
      groupKey: `insta360:${date}_${time}_${seq}`,
      role: isPreview ? 'previa' : secondary ? 'lente-secundaria' : 'principal',
      roleLabel: isPreview ? t('Prévia em baixa resolução') : secondary ? t('Lente {lens}', { lens }) : ext === 'insv' ? t('Gravação 360° (lente 00)') : t('Gravação'),
      wall: wallFrom(date, time),
    };
  }
  // DJI: DJI_20261128114126_0001_D.MP4 e DJI_20261128114126_0001_D.LRF
  const dji = /^DJI_(\d{8})(\d{6})_(\d{4})/i.exec(name);
  if (dji) {
    const [, date, time, seq] = dji;
    const isPreview = ext === 'lrf';
    return {
      brand: 'dji', ext, seq,
      groupKey: `dji:${date}${time}_${seq}`,
      role: isPreview ? 'previa' : 'principal',
      roleLabel: isPreview ? t('Prévia em baixa resolução (LRF)') : t('Gravação'),
      wall: wallFrom(date, time),
    };
  }
  const djiOld = /^DJI_(\d{4})\./i.exec(name);
  if (djiOld) {
    const isPreview = ext === 'lrf';
    return { brand: 'dji', ext, seq: djiOld[1], groupKey: `dji:old_${djiOld[1]}`, role: isPreview ? 'previa' : 'principal', roleLabel: isPreview ? t('Prévia (LRF)') : t('Gravação') };
  }
  return { brand: 'other', ext, groupKey: `file:${name.toLowerCase()}`, role: ext === 'lrv' || ext === 'lrf' ? 'previa' : 'principal', roleLabel: t('Gravação') };
}

/** Lê data e hora, com segundos, de um nome original de câmera digitado ou colado pela pessoa
 * (ex.: VID_20261128_123047_00_003.insv ou DJI_20261128114126_0001_D.MP4). */
export function wallFromOriginalName(input: string): { wall: WallClock; brand: 'dji' | 'insta360' } | undefined {
  const s = input.trim();
  const ins = /(?:VID|LRV|IMG)_(\d{8})_(\d{6})/i.exec(s);
  if (ins) { const w = wallFrom(ins[1], ins[2]); if (w) return { wall: w, brand: 'insta360' }; }
  const dji = /DJI_(\d{8})(\d{6})/i.exec(s);
  if (dji) { const w = wallFrom(dji[1], dji[2]); if (w) return { wall: w, brand: 'dji' }; }
  return undefined;
}

/** Nome só com números (ex.: 1000263193.mp4): é como a galeria do Android entrega o vídeo ao navegador,
 * sem o nome original da câmera. */
export const isGalleryPickerName = (name: string) => /^\d{6,}(\.[a-z0-9]+)?$/i.test(name.trim());

export const VIDEO_EXTS = ['mp4', 'mov', 'insv', 'lrv', 'lrf'];

export interface GroupedFile<T> { item: T; parsed: ParsedName }
export interface FileGroup<T> { key: string; primary: GroupedFile<T>; companions: GroupedFile<T>[] }

const ROLE_RANK: Record<FileRole, number> = { principal: 0, 'lente-secundaria': 1, previa: 2 };

/** Agrupa arquivos pela captura: lentes e prévias acompanham o arquivo principal e não geram FITs próprios. */
export function groupFiles<T>(items: T[], nameOf: (t: T) => string): FileGroup<T>[] {
  const map = new Map<string, GroupedFile<T>[]>();
  for (const item of items) {
    const parsed = parseCameraName(nameOf(item));
    const arr = map.get(parsed.groupKey) ?? [];
    arr.push({ item, parsed });
    map.set(parsed.groupKey, arr);
  }
  const groups: FileGroup<T>[] = [];
  for (const [key, arr] of map) {
    arr.sort((a, b) => ROLE_RANK[a.parsed.role] - ROLE_RANK[b.parsed.role] || nameOf(a.item).localeCompare(nameOf(b.item)));
    groups.push({ key, primary: arr[0], companions: arr.slice(1) });
  }
  return groups;
}
