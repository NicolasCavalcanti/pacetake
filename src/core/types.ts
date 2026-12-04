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

export interface IndicatorStat { key: IndicatorKey; count: number; firstT: number; lastT: number }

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
  periodStart: number;
  periodEnd: number;
  records: Sample[];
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
