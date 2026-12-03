import type { Mp4Meta } from '../core/mp4';
import type { DeriveResult, Coverage } from '../core/engine';
import type { Brand, FileRole } from '../core/naming';
import type { WallClock } from '../core/time';

export interface ClipFile { name: string; size: number; role: FileRole; roleLabel: string }

export type CandidateKind = 'meta-utc' | 'meta-local' | 'filename' ;

export interface TimeCandidate {
  kind: CandidateKind;
  label: string;
  hint: string;
  raw: string;
  /** instante UTC já resolvido (meta-utc) */
  instant?: number;
  /** horário de parede, resolvido com o fuso escolhido (meta-local, filename) */
  wall?: WallClock;
}

export interface ConfirmedTime {
  startMs: number;
  timeZone: string;
  source: string;
  raw?: string;
}

export type ClipMode = 'file' | 'manual';

export interface Clip {
  id: string;
  name: string;
  mode: ClipMode;
  brand: Brand;
  ext: string;
  file?: File;
  files: ClipFile[];
  metaStatus: 'reading' | 'ok' | 'failed' | 'none';
  meta?: Mp4Meta;
  candidates: TimeCandidate[];
  confirmed: ConfirmedTime | null;
  durationS?: number;
  durationSource?: 'contêiner' | 'manual';
  /** INSV: metadado ainda não validado; exige conferência no editor Insta360 */
  durationNeedsCheck: boolean;
  durationChecked: boolean;
  deltaOverride: number | null;
  allowPartial: boolean;
  result?: DeriveResult;
  resultKey?: string;
  feedback?: { worked: boolean; reason?: string; appVersion?: string; os?: string };
  signals: string[];
}

export type ClipStatus =
  | 'confirmar-horario' | 'precisa-horario' | 'precisa-confirmacao' | 'sem-correspondencia' | 'cobertura-parcial'
  | 'pronto' | 'processando' | 'gerado' | 'erro-exportacao';

export const STATUS_LABEL: Record<ClipStatus, string> = {
  'confirmar-horario': 'Horário a confirmar',
  'precisa-horario': 'Precisa de horário',
  'precisa-confirmacao': 'Precisa de confirmação',
  'sem-correspondencia': 'Sem correspondência',
  'cobertura-parcial': 'Cobertura parcial',
  pronto: 'Pronto para gerar',
  processando: 'Processando',
  gerado: 'Gerado e validado',
  'erro-exportacao': 'Erro de exportação',
};

export const STATUS_TONE: Record<ClipStatus, 'warn' | 'error' | 'info' | 'success'> = {
  'confirmar-horario': 'warn', 'precisa-horario': 'warn', 'precisa-confirmacao': 'warn', 'sem-correspondencia': 'error', 'cobertura-parcial': 'warn',
  pronto: 'info', processando: 'info', gerado: 'success', 'erro-exportacao': 'error',
};

export function clipStatus(c: Clip, cov: Coverage | null, processing: boolean, currentKey: string | null): ClipStatus {
  if (processing) return 'processando';
  if (!c.confirmed) return c.candidates.length && c.durationS ? 'confirmar-horario' : 'precisa-horario';
  if (!c.durationS) return 'precisa-horario';
  if (c.durationNeedsCheck && !c.durationChecked) return 'precisa-confirmacao';
  if (c.result && c.resultKey === currentKey) return c.result.ok ? 'gerado' : c.result.coverage.status === 'none' ? 'sem-correspondencia' : 'erro-exportacao';
  if (!cov) return 'precisa-horario';
  if (cov.status === 'none') return 'sem-correspondencia';
  if (cov.status === 'partial') return c.allowPartial ? 'pronto' : 'cobertura-parcial';
  return 'pronto';
}

let seq = 0;
export const newId = () => `c${Date.now().toString(36)}${(seq++).toString(36)}`;

import type { DestinationId } from '../core/types';
/** Aviso quando a câmera do arquivo não combina com o editor escolhido. */
export function destinationMismatch(c: Clip, dest: DestinationId | null): string | null {
  if (!dest) return null;
  if (c.brand === 'insta360' && dest === 'mimo') return 'Arquivo da Insta360 com destino DJI Mimo. O Mimo trabalha com filmagens DJI; confira o destino.';
  if (c.brand === 'dji' && dest !== 'mimo') return 'Arquivo da DJI com destino Insta360. Confira se o editor escolhido abre este vídeo.';
  if (c.ext === 'insv' && dest !== 'mimo') return null;
  return null;
}
