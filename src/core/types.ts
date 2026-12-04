import { tk } from '../i18n';
export type IndicatorKey = 'position' | 'speed' | 'distance' | 'altitude' | 'heartRate' | 'cadence' | 'power' | 'temperature';

/** Rótulos (texto-fonte; traduza com t()). */
export const INDICATOR_LABEL: Record<IndicatorKey, string> = {
  position: tk('Posição (GPS)'), speed: tk('Velocidade'), distance: tk('Distância'), altitude: tk('Altitude'),
  heartRate: tk('Frequência cardíaca'), cadence: tk('Cadência'), power: tk('Potência'), temperature: tk('Temperatura'),
};
export const INDICATOR_KEYS = Object.keys(INDICATOR_LABEL) as IndicatorKey[];

export interface Sample {
  t: number; // epoch ms UTC
  lat?: number; lon?: number; // semicírculos
  alt?: number; speed?: number; dist?: number;
  hr?: number; cad?: number; fcad?: number; power?: number; temp?: number;
}

export interface TimerEvt { t: number; kind: 'start' | 'stop' }
export interface Interval { start: number; end: number }

/** Presença de um indicador na atividade: primeira e última amostra, lacunas próprias e o limiar usado. */
export interface IndicatorStat { key: IndicatorKey; count: number; firstT: number; lastT: number; gaps: Interval[]; gapThrMs: number }

export interface Activity {
  fileName: string;
  size: number;
  sha256: string;
  sport: string;
  subSport?: string;
  manufacturer?: string;
  product?: string;
  sessionStart: number;
  sessionEnd: number;
  elapsedS: number;
  timerS?: number;
  totalDistanceM?: number;
  /** Primeira amostra com medições (registros só com horário não contam). */
  periodStart: number;
  /** Fim das medições: última amostra útil (+ até 1 s, se a sessão continua). */
  periodEnd: number;
  /** Só amostras com ao menos um indicador. */
  records: Sample[];
  /** Registros que só tinham horário, sem medições: ignorados. */
  emptyRecordCount: number;
  timerEvents: TimerEvt[];
  pauses: Interval[];
  gaps: Interval[];
  medianIntervalS: number;
  indicators: IndicatorStat[];
  lapCount: number;
  localOffsetMin?: number;
  omittedRecordFields: string[];
  unknownFieldCount: number;
  developerFieldCount: number;
  warnings: string[];
}

export type FitErrorKind = 'not-fit' | 'too-large' | 'corrupt' | 'unsupported' | 'no-data';
export interface FitAnalysisError { kind: FitErrorKind; message: string; detail?: string }

export type DestinationId = 'mimo' | 'insta360-app' | 'insta360-studio';
