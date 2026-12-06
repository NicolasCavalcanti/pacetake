import type { Mp4Meta } from '../core/mp4';
import type { DeriveResult, Coverage } from '../core/engine';
import type { Brand, FileRole } from '../core/naming';
import type { StartField, StartResolution, StartSource, WallDate, WallTime } from '../core/startTime';
import type { DestinationId } from '../core/types';
import { t, tk } from '../i18n';

export interface ClipFile { name: string; size: number; role: FileRole; roleLabel: string }

export type FieldOrigin = 'auto' | 'manual';

/** Início aplicado (C). Fica separado do ajuste entre relógios (Δ). */
export interface ConfirmedTime {
  startMs: number;
  timeZone: string;
  source: string;
  raw?: string;
  fields: { date: FieldOrigin; time: FieldOrigin; tz: FieldOrigin };
  /** fuso deduzido do deslocamento entre nome (local) e metadado (UTC); o instante é exato */
  zoneInferred?: boolean;
}

/** O que falta para resolver o início, preservando o que já foi lido. */
export interface PendingTime {
  date?: WallDate;
  time?: WallTime;
  needs: StartField[];
  reason: string;
  review: boolean;
  source: string;
  raw?: string;
  /** origens divergentes lidas do arquivo (nome e metadado), para escolher uma */
  alternatives?: StartSource[];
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
  /** valor extraído dos metadados, preservado mesmo após edição manual */
  extractedRaw?: string;
  /** leitura automática do início, guardada para "voltar ao valor lido" (RF-02) */
  auto?: StartResolution;
  confirmed: ConfirmedTime | null;
  pending: PendingTime | null;
  editing: boolean;
  durationS?: number;
  durationSource?: 'metadados' | 'manual';
  deltaOverride: number | null;
  allowPartial: boolean;
  result?: DeriveResult;
  resultKey?: string;
  /** retorno da pessoa sobre a importação no editor, preso à versão do arquivo (key = resultKey da geração) */
  feedback?: Feedback;
  /** sinais técnicos de vídeo editado, exportado ou com velocidade alterada (RF-05) */
  signals: string[];
  /** a pessoa confirmou que este arquivo é a filmagem original, apesar dos sinais; nunca é herdado por outro arquivo */
  footageConfirmed?: boolean;
}

export type FeedbackAnswer = 'worked' | 'failed' | 'untested';
/** Categorias de falha informadas pela pessoa (ids estáveis, para o relatório e para métricas opcionais). */
export const FEEDBACK_REASONS = [
  { id: 'time', label: tk('Dados fora do tempo') },
  { id: 'rejected', label: tk('Arquivo não aceito') },
  { id: 'indicators', label: tk('Indicadores faltando') },
  { id: 'not-found', label: tk('Não encontrei o arquivo no celular') },
  { id: 'other', label: tk('Outro') },
] as const;
export const reasonLabel = (id?: string) => FEEDBACK_REASONS.find((r) => r.id === id)?.label;
export interface Feedback { answer: FeedbackAnswer; reason?: string; appVersion?: string; os?: string; key?: string; /** retorno anônimo enviado (RF-14) */ sent?: boolean }

const REEXPORT_HINT = /(lavf|ffmpeg|handbrake|capcut|premiere|davinci|imovie|final cut|vn video|inshot|adobe|videoleap)/i;
const EDITED_NAME = /(capcut|inshot|videoleap|quik|[_ -]edit(ed|or)?\b|export)/i;
/** Vídeo exportado pelo editor do DJI Mimo: dji_export_AAAAMMDD_HHMMSS_<milissegundos>_editor.mp4 */
const MIMO_EXPORT = /^dji_export_/i;

/** Sinais de que o arquivo não é a filmagem original (reexportação, câmera lenta, timelapse). Ausência de sinal não prova nada. */
export function footageSignals(meta: Mp4Meta | undefined, name: string): string[] {
  const out: string[] = [];
  if (meta?.encoder && REEXPORT_HINT.test(meta.encoder)) out.push(t('O vídeo indica reexportação por "{encoder}". Use a filmagem original da câmera.', { encoder: meta.encoder }));
  if (meta?.fps && meta.fps >= 100) out.push(t('Gravação a {fps} qps. Se for câmera lenta, o fluxo não é suportado.', { fps: Math.round(meta.fps) }));
  if (meta?.fps && meta.fps > 0 && meta.fps < 10) out.push(t('Taxa de quadros muito baixa: pode ser timelapse, que não é suportado.'));
  if (MIMO_EXPORT.test(name)) out.push(t('Vídeo exportado pelo editor do DJI Mimo ({name}). Para o painel do Mimo, use o clipe original: num vídeo exportado, o Mimo compara os dados com a hora da exportação e recusa o arquivo.', { name }));
  else if (EDITED_NAME.test(name)) out.push(t('O nome do arquivo sugere uma versão editada ou exportada ({name}).', { name }));
  return out;
}

/** Há sinais de risco e a pessoa ainda não confirmou que é o original? */
export const footageAtRisk = (c: Clip) => c.signals.length > 0 && !c.footageConfirmed;

export type ClipStatus =
  | 'lendo' | 'aguardando-horario' | 'precisa-revisao' | 'aguardando-duracao' | 'editando' | 'aguardando-atividade'
  | 'sem-correspondencia' | 'filmagem-a-confirmar' | 'cobertura-parcial' | 'pronto' | 'processando' | 'gerado' | 'erro-exportacao';

export const STATUS_LABEL: Record<ClipStatus, string> = {
  lendo: tk('Lendo metadados'),
  'aguardando-horario': tk('Aguardando horário'),
  'precisa-revisao': tk('Início a confirmar'),
  'aguardando-duracao': tk('Aguardando duração'),
  editando: tk('Edição pendente'),
  'aguardando-atividade': tk('Aguardando atividade'),
  'sem-correspondencia': tk('Sem correspondência'),
  'filmagem-a-confirmar': tk('Confira se é o original'),
  'cobertura-parcial': tk('Cobertura parcial'),
  pronto: tk('Pronto para gerar'),
  processando: tk('Processando'),
  gerado: tk('FIT validado'),
  'erro-exportacao': tk('Erro de exportação'),
};

export const STATUS_TONE: Record<ClipStatus, 'warn' | 'error' | 'info' | 'success'> = {
  lendo: 'info', 'aguardando-horario': 'warn', 'precisa-revisao': 'warn', 'aguardando-duracao': 'warn', editando: 'warn', 'aguardando-atividade': 'info',
  'sem-correspondencia': 'error', 'filmagem-a-confirmar': 'warn', 'cobertura-parcial': 'warn', pronto: 'info', processando: 'info', gerado: 'success', 'erro-exportacao': 'error',
};

export const isTimed = (c: Clip) => !!c.confirmed && !!c.durationS && !c.editing;

export function clipStatus(c: Clip, cov: Coverage | null, processing: boolean, currentKey: string | null): ClipStatus {
  if (processing) return 'processando';
  if (c.metaStatus === 'reading') return 'lendo';
  if (c.editing) return 'editando';
  if (!c.confirmed) return c.pending?.review ? 'precisa-revisao' : 'aguardando-horario';
  if (!c.durationS) return 'aguardando-duracao';
  if (c.result && c.resultKey === currentKey) return c.result.ok ? 'gerado' : !c.result.failed && c.result.coverage.status === 'none' ? 'sem-correspondencia' : 'erro-exportacao';
  // horário resolvido; sem a atividade FIT ainda não há cobertura para calcular
  if (!cov) return 'aguardando-atividade';
  if (cov.status === 'none') return 'sem-correspondencia';
  if (footageAtRisk(c)) return 'filmagem-a-confirmar';
  if (cov.status === 'partial') return c.allowPartial ? 'pronto' : 'cobertura-parcial';
  return 'pronto';
}

let seq = 0;
export const newId = () => `c${Date.now().toString(36)}${(seq++).toString(36)}`;

/** Aviso quando a câmera do arquivo não combina com o editor escolhido. */
export function destinationMismatch(c: Clip, dest: DestinationId | null): string | null {
  if (!dest) return null;
  if (c.brand === 'insta360' && dest === 'mimo') return t('Arquivo da Insta360 com destino DJI Mimo. O Mimo trabalha com filmagens DJI; confira o destino.');
  if (c.brand === 'dji' && dest !== 'mimo') return t('Arquivo da DJI com destino Insta360. Confira se o editor escolhido abre este vídeo.');
  return null;
}

const ORIGIN_WORD = { date: tk('data'), time: tk('horário'), tz: tk('fuso') };

export function originLabel(c: ConfirmedTime): string {
  const f = c.fields;
  if (f.date === 'auto' && f.time === 'auto' && f.tz === 'auto') return c.zoneInferred ? t('Horário detectado nos metadados; fuso deduzido') : t('Horário detectado nos metadados');
  if (f.date === 'manual' && f.time === 'manual' && f.tz === 'manual') return t('Horário informado manualmente');
  const list = (o: FieldOrigin) => (['date', 'time', 'tz'] as const).filter((k) => f[k] === o).map((k) => t(ORIGIN_WORD[k])).join(t(' e '));
  return t('{auto} dos metadados; {manual} informado(s) por você', { auto: list('auto'), manual: list('manual') });
}
