// Matriz de homologação por destino (RF-08, RF-17). Fonte única para o app, a página pública e o README.
// Regra: só é "homologado" com importação real e indicadores conferidos no início, no meio e no fim do vídeo.
// Validação interna do FIT (estrutura, CRC, janela) não conta como homologação.
import type { DestinationId } from './types';
import { tk } from '../i18n';

export type CompatStatus = 'homologado' | 'em-teste' | 'nao-testado' | 'nao-suportado';

/** Um teste real de importação num editor. Datas em AAAA-MM-DD. */
export interface CompatTest {
  date: string;
  appVersion: string; // versão do PaceTake usada
  editorVersion?: string;
  device?: string; // sistema / aparelho, sem identificar a pessoa
  camera?: string;
  recording?: string; // tipo de gravação (MP4 plano, INSV 360°…)
  fitSource?: string; // relógio ou app que gerou o FIT original
  timeZone?: string;
  import: 'aceito' | 'recusado' | 'pendente';
  /** indicadores conferidos no editor no começo, no meio e no fim do vídeo */
  indicators?: { start: boolean; middle: boolean; end: boolean };
  /** texto-fonte (traduza com t()) */
  outcome: string;
  evidence?: string;
}

export interface CompatEntry {
  destination: DestinationId;
  status: CompatStatus;
  /** última atualização desta linha, AAAA-MM-DD */
  updated: string;
  /** texto-fonte (traduza com t()) */
  summary: string;
  /** alternativa quando algo não funciona (texto-fonte) */
  workaround?: string;
  tests: CompatTest[];
}

export const COMPAT_LABEL: Record<CompatStatus, string> = {
  homologado: tk('Homologado'),
  'em-teste': tk('Em teste'),
  'nao-testado': tk('Não testado'),
  'nao-suportado': tk('Não suportado'),
};
export const COMPAT_TONE: Record<CompatStatus, 'success' | 'warn' | 'neutral' | 'error'> = {
  homologado: 'success', 'em-teste': 'warn', 'nao-testado': 'neutral', 'nao-suportado': 'error',
};

export const COMPAT: CompatEntry[] = [
  {
    destination: 'mimo',
    status: 'em-teste',
    updated: '2026-12-06',
    summary: tk('Em teste no Android com uma DJI Osmo Nano. No primeiro teste, o Mimo recusou o arquivo num vídeo já exportado pelo Mimo; a ajuda da DJI confirma que a exportação muda a hora do vídeo. Falta testar com o clipe aberto pelo álbum da câmera.'),
    workaround: tk('No Mimo, conecte a câmera e abra o clipe pelo álbum da câmera, não um vídeo já exportado pelo Mimo. Se o Mimo não achar os dados, confira o início do clipe com segundos pelo nome original (DJI_AAAAMMDDHHMMSS) e gere de novo.'),
    tests: [
      { date: '2026-12-06', appVersion: '0.5.0', device: 'Android', camera: 'DJI Osmo Nano', recording: tk('MP4 exportado pelo editor do Mimo'), import: 'recusado',
        outcome: tk('O Mimo recusou: "Tempo do arquivo de dados esportivos incompatível com o tempo de gravação de vídeo". O vídeo era uma exportação do editor do Mimo, feita quase duas horas depois da gravação, e o FIT cobria o horário da gravação. Causa provável: o Mimo compara os dados com a hora da exportação. Falta repetir com o clipe original.') },
    ],
  },
  {
    destination: 'insta360-app',
    status: 'em-teste',
    updated: '2026-12-04',
    summary: tk('Em teste no Android com uma Insta360 X5 (vídeo 360°). O app passou a ler o arquivo depois da correção do cabeçalho (0.2.0); a correspondência com o vídeo aguarda novo teste com o início corrigido (0.2.1).'),
    workaround: tk('Se o app disser que os dados não correspondem ao vídeo, confira os segundos do início no nome do arquivo (VID_AAAAMMDD_HHMMSS). Se recusar o .fit, use o .gpx do mesmo clipe.'),
    tests: [
      { date: '2026-12-03', appVersion: '0.1', device: 'Android', camera: 'Insta360 X5', recording: tk('INSV 360°'), import: 'recusado',
        outcome: tk('Arquivo recusado pelo app. Causa provável: byte de protocolo fora do padrão no cabeçalho do FIT, corrigido na 0.2.0.') },
      { date: '2026-12-04', appVersion: '0.2.0', device: 'Android', camera: 'Insta360 X5', recording: tk('INSV 360°'), import: 'aceito',
        indicators: { start: false, middle: false, end: false },
        outcome: tk('Arquivo lido, mas o app avisou que os dados não correspondem ao vídeo: o início do clipe estava sem os segundos, porque o app mostra só hora e minuto. Corrigido na 0.2.1; falta repetir o teste.') },
    ],
  },
  {
    destination: 'insta360-studio',
    status: 'nao-testado',
    updated: '2026-12-04',
    summary: tk('Ainda sem importação real registrada. O Studio não corrige horário de Stats, então o arquivo já sai com o ajuste aplicado.'),
    workaround: tk('Se o Studio recusar o .fit, use o .gpx do mesmo clipe. Se os dados não aparecerem, confira o início com segundos pelo nome do arquivo.'),
    tests: [],
  },
];

export const compatOf = (d: DestinationId) => COMPAT.find((c) => c.destination === d)!;

/** Um teste que homologa: importação aceita, indicadores conferidos no início, no meio e no fim, com data e evidência. */
export const testHomologates = (x: CompatTest) =>
  x.import === 'aceito' && !!x.indicators?.start && !!x.indicators.middle && !!x.indicators.end && /^\d{4}-\d{2}-\d{2}$/.test(x.date) && !!x.evidence && !!x.editorVersion;

/** "Homologado" só com pelo menos um teste real que cumpra a regra. */
export const statusIsJustified = (e: CompatEntry) => e.status !== 'homologado' || e.tests.some(testHomologates);
