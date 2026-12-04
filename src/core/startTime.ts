// Resolução do início original do vídeo (RF03/RF05, especificação v1.2, seção 4.3).
// Automático primeiro: só pede à pessoa o que os metadados não resolvem de forma inequívoca.
import type { Mp4Meta } from './mp4';
import { naiveWallClock, tzOffsetMinutes, type WallClock } from './time';
import { t, tk } from '../i18n';

export interface WallDate { y: number; mo: number; d: number }
export interface WallTime { h: number; mi: number; s: number }
export type StartField = 'date' | 'time' | 'tz' | 'duration';

/** Uma origem lida do arquivo, mostrada lado a lado quando as origens divergem (RF-02). */
export interface StartSource { from: 'name' | 'meta'; date: WallDate; time: WallTime }

export type StartResolution =
  | { kind: 'resolved'; instant: number; timeZone: string; source: string; raw: string;
      /** fuso deduzido pela diferença entre o nome (horário local) e o metadado (UTC): o instante é exato, o nome do fuso é dedução */
      zoneInferred?: boolean; offsetMin?: number }
  | { kind: 'partial'; date?: WallDate; time?: WallTime; needs: StartField[]; reason: string; source: string; raw?: string; review: boolean;
      /** origens divergentes, para a pessoa escolher uma (a confirmar) */
      alternatives?: StartSource[] };

const TOL_MS = 2000;
const MIN_YEAR = 2005;

const wallAsUtc = (w: WallClock) => Date.UTC(w.y, w.mo - 1, w.d, w.h, w.mi, w.s);
const fmtRaw = (w: WallClock) => `${w.y}-${String(w.mo).padStart(2, '0')}-${String(w.d).padStart(2, '0')} ${String(w.h).padStart(2, '0')}:${String(w.mi).padStart(2, '0')}:${String(w.s).padStart(2, '0')}`;
const split = (w: WallClock): { date: WallDate; time: WallTime } => ({ date: { y: w.y, mo: w.mo, d: w.d }, time: { h: w.h, mi: w.mi, s: w.s } });

/** Fusos com nome amigável, usados primeiro nas listas e para nomear um deslocamento detectado. */
export const COMMON_ZONES: { id: string; label: string }[] = [
  { id: 'America/Sao_Paulo', label: tk('Brasília') },
  { id: 'America/Manaus', label: 'Manaus' },
  { id: 'America/Cuiaba', label: tk('Cuiabá') },
  { id: 'America/Rio_Branco', label: 'Rio Branco' },
  { id: 'America/Noronha', label: 'Fernando de Noronha' },
  { id: 'UTC', label: 'UTC' },
  { id: 'America/Argentina/Buenos_Aires', label: 'Buenos Aires' },
  { id: 'America/Santiago', label: 'Santiago' },
  { id: 'America/New_York', label: tk('Nova York') },
  { id: 'America/Los_Angeles', label: tk('Los Angeles') },
  { id: 'Europe/Lisbon', label: tk('Lisboa') },
  { id: 'Europe/London', label: tk('Londres') },
  { id: 'Europe/Madrid', label: tk('Madri') },
  { id: 'Europe/Paris', label: tk('Paris') },
  { id: 'Asia/Tokyo', label: tk('Tóquio') },
];

/** Nome amigável de um fuso, no idioma atual (ou o identificador IANA). */
export const zoneLabel = (id: string) => { const z = COMMON_ZONES.find((c) => c.id === id); return z ? t(z.label) : id.replace(/_/g, ' '); };

/** Escolhe um fuso nomeado com o deslocamento dado no instante; senão, um fuso fixo Etc/GMT. */
export function zoneForOffset(offsetMin: number, at: number): string {
  const named = COMMON_ZONES.find((z) => tzOffsetMinutes(z.id, at) === offsetMin);
  if (named) return named.id;
  if (offsetMin % 60 === 0) return offsetMin === 0 ? 'UTC' : `Etc/GMT${offsetMin > 0 ? '-' : '+'}${Math.abs(offsetMin / 60)}`;
  return 'UTC';
}

export function resolveStart(meta: Mp4Meta | undefined, nameWall: WallClock | undefined): StartResolution {
  const mvhdOk = meta?.creationNaiveMs !== undefined && new Date(meta.creationNaiveMs).getUTCFullYear() >= MIN_YEAR;
  const mv = mvhdOk ? naiveWallClock(meta!.creationNaiveMs!) : undefined;
  const nameOk = nameWall && nameWall.y >= MIN_YEAR ? nameWall : undefined;

  if (mv && nameOk) {
    const diff = meta!.creationNaiveMs! - wallAsUtc(nameOk);
    if (Math.abs(diff) <= TOL_MS) {
      // metadado e nome trazem o mesmo horário de parede: horário local da câmera, sem fuso
      return { kind: 'partial', ...split(mv), needs: ['tz'], review: false, source: t('Metadados do vídeo (horário local da câmera)'),
        reason: t('Data e horário lidos; falta saber em qual fuso a câmera gravou.'), raw: t('{v} (creation_time; igual ao nome do arquivo)', { v: fmtRaw(mv) }) };
    }
    const q = Math.round(diff / 900000) * 900000;
    if (Math.abs(diff - q) <= TOL_MS && Math.abs(q) <= 14 * 3600000 && q !== 0) {
      // metadado em UTC e nome em horário local: o instante e o fuso ficam definidos
      const instant = meta!.creationNaiveMs!;
      return { kind: 'resolved', instant, timeZone: zoneForOffset(-q / 60000, instant), source: t('Metadados do vídeo (UTC) e nome do arquivo (horário local)'),
        raw: t('{mv} UTC (creation_time); {name} local (nome do arquivo)', { mv: fmtRaw(mv), name: fmtRaw(nameOk) }), zoneInferred: true, offsetMin: -q / 60000 };
    }
    return { kind: 'partial', ...split(nameOk), needs: ['tz'], review: true, source: t('Nome do arquivo'),
      reason: t('Os metadados e o nome do arquivo indicam horários diferentes. Confira o início no editor ou na câmera.'),
      raw: t('{mv} (creation_time); {name} (nome do arquivo)', { mv: fmtRaw(mv), name: fmtRaw(nameOk) }),
      alternatives: [{ from: 'name', ...split(nameOk) }, { from: 'meta', ...split(mv) }] };
  }
  if (mv) {
    // sem o nome original da câmera, o arquivo pode ser uma cópia salva pela galeria ou exportada
    // por um app: a data gravada nele pode ser a da cópia. Vira sugestão a conferir, nunca "só o fuso".
    return { kind: 'partial', ...split(mv), needs: ['date', 'time', 'tz'], review: true, source: t('Metadados do arquivo (a conferir)'),
      reason: t('Este arquivo não tem o nome original da câmera: pode ser uma cópia salva pela galeria ou exportada por um app, e a data dele pode ser a da cópia. Confira a data e o horário no app da câmera.'),
      raw: t('{v} (creation_time, arquivo sem nome original)', { v: fmtRaw(mv) }) };
  }
  if (nameOk) {
    return { kind: 'partial', ...split(nameOk), needs: ['tz'], review: false, source: t('Nome do arquivo'),
      reason: t('Data e horário lidos do nome do arquivo; falta o fuso.'), raw: t('{v} (nome do arquivo)', { v: fmtRaw(nameOk) }) };
  }
  return { kind: 'partial', needs: ['date', 'time', 'tz'], review: false, source: t('Manual'),
    reason: t('Informe a data e o horário de início da gravação original.') };
}

// --- Validação de entradas manuais (CA28) ------------------------------------------------------

export function parseDateBR(v: string): WallDate | null {
  const t = v.trim();
  let m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t);
  let d: WallDate | null = null;
  if (m) d = { d: +m[1], mo: +m[2], y: +m[3] };
  m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (m) d = { y: +m[1], mo: +m[2], d: +m[3] };
  if (!d) return null;
  const dt = new Date(Date.UTC(d.y, d.mo - 1, d.d));
  if (dt.getUTCFullYear() !== d.y || dt.getUTCMonth() !== d.mo - 1 || dt.getUTCDate() !== d.d) return null;
  return d;
}

export function parseTimeHMS(v: string): WallTime | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/.exec(v.trim());
  return m ? { h: +m[1], mi: +m[2], s: +m[3] } : null;
}

export const fmtDateBR = (d: WallDate) => `${String(d.d).padStart(2, '0')}/${String(d.mo).padStart(2, '0')}/${d.y}`;
export const fmtTimeHMS = (t: WallTime) => `${String(t.h).padStart(2, '0')}:${String(t.mi).padStart(2, '0')}:${String(t.s).padStart(2, '0')}`;
