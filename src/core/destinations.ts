import type { DestinationId, IndicatorKey } from './types';
import { tk } from '../i18n';

export const PROFILE_VERSION = 'pt-derivado-1.3.0';
export const APP_VERSION = '0.5.2';

export interface Destination {
  id: DestinationId;
  label: string;
  short: string;
  fileSuffix: string;
  platform: string;
  /** Indicadores que o destino deve exibir, conforme documentação; confirmar na homologação. */
  indicators: IndicatorKey[];
  /** O destino oferece correção de horário própria? */
  hasOwnTimeCorrection: boolean;
  /** O destino aceita GPX com horários; o PaceTake gera um GPX como alternativa ao FIT. */
  gpxAlternative: boolean;
  /** Textos-fonte (platform, summary, importSteps, notes): traduza com t() ao exibir. */
  summary: string;
  importSteps: string[];
  notes: string[];
}

export const DESTINATIONS: Destination[] = [
  {
    id: 'mimo',
    label: 'DJI Mimo',
    short: 'Mimo',
    fileSuffix: 'mimo',
    platform: tk('Celular'),
    indicators: ['position', 'speed', 'distance', 'altitude', 'heartRate', 'cadence', 'power'],
    hasOwnTimeCorrection: true,
    gpxAlternative: false,
    summary: tk('Clipes de câmeras DJI editados no celular.'),
    importSteps: [
      tk('Salve o arquivo FIT no celular (se baixou o ZIP, extraia antes).'),
      tk('No DJI Mimo, conecte a câmera e toque no ícone do álbum na tela inicial. Abra o clipe pelo álbum da câmera, e não um vídeo do celular já exportado pelo Mimo (dji_export_…): segundo a DJI, a exportação muda a hora do vídeo e os dados deixam de casar. Em File Info, a data e a hora devem ser as do início da gravação.'),
      tk('Toque em Dashboard. Em Importação de dados, escolha Importar c/ dados esportivos (o item com ícone de pasta) e selecione o FIT deste clipe.'),
      tk('Confira os indicadores no começo e perto do fim do clipe. Só depois exporte o vídeo.'),
    ],
    notes: [
      tk('Se o Mimo disser que o tempo do arquivo de dados esportivos é incompatível com o tempo de gravação do vídeo, o vídeo aberto provavelmente já foi exportado pelo Mimo. Abra o clipe pelo álbum da câmera, com a câmera conectada, aplique o painel e só depois exporte.'),
      tk('Se o Mimo não encontrar os dados no vídeo, o início do clipe no PaceTake não bate com o da gravação. Confira data, hora e segundos pelo nome original do arquivo (DJI_AAAAMMDDHHMMSS), corrija em Conferir sincronização e gere de novo.'),
      tk('O ajuste de horário já está aplicado no arquivo. Não aplique outro ajuste no Mimo; se algo estiver fora do lugar, ajuste aqui e gere de novo.'),
      tk('Câmera lenta, timelapse e vídeos com velocidade alterada não são suportados.'),
    ],
  },
  {
    id: 'insta360-app',
    label: 'Insta360 App',
    short: 'Insta360 App',
    fileSuffix: 'insta360app',
    platform: tk('Celular'),
    indicators: ['position', 'speed', 'distance', 'altitude', 'heartRate', 'cadence', 'power'],
    hasOwnTimeCorrection: true,
    gpxAlternative: true,
    summary: tk('Edição e Stats pelo celular, incluindo vídeos 360° reenquadrados.'),
    importSteps: [
      tk('Baixe no celular o arquivo .fit deste clipe. Se ele veio dentro de um .zip, extraia antes: o app da Insta360 não abre ZIP.'),
      tk('No app Insta360, abra a gravação original no álbum. Em vídeo 360°, faça o reenquadramento (Frame Cut) e siga para Editar.'),
      tk('Toque em Stats, depois em Fonte de dados > Arquivos locais, e selecione o .fit desta gravação. Também dá para compartilhar o .fit com o app Insta360 pelo gerenciador de arquivos do celular.'),
      tk('Se o app recusar o .fit, repita o passo anterior com o .gpx deste clipe (alternativa gerada junto).'),
      tk('Confira os indicadores no começo e perto do fim. Exporte como vídeo plano (por exemplo, vertical para Reel).'),
    ],
    notes: [
      tk('Se o app disser que os dados do esporte não correspondem ao vídeo atual, o início do clipe no PaceTake não bate com o da gravação. O app mostra só hora e minuto; os segundos estão no nome do arquivo (VID_AAAAMMDD_HHMMSS). Corrija em Conferir sincronização e gere de novo.'),
      tk('Selecione o arquivo que termina em .fit ou .gpx. Um .zip aparece como arquivo incompatível no app.'),
      tk('O GPX leva posição, altitude, horário, frequência cardíaca, cadência e temperatura. Velocidade e distância o app calcula pelo GPS; potência só vai no FIT.'),
      tk('O ajuste de horário já está aplicado no arquivo. Evite usar a correção de horário do Stats; se precisar, ajuste aqui e gere de novo.'),
      tk('Vídeo com Stats deve ser exportado plano. A exportação esférica 360° com Stats não é suportada pela Insta360.'),
      tk('Timelapse, TimeShift, câmera lenta e Bullet Time não aceitam Stats.'),
    ],
  },
  {
    id: 'insta360-studio',
    label: 'Insta360 Studio',
    short: 'Studio',
    fileSuffix: 'studio',
    platform: tk('Computador'),
    indicators: ['position', 'speed', 'distance', 'altitude'],
    hasOwnTimeCorrection: false,
    gpxAlternative: true,
    summary: tk('Edição e Stats no computador. O FIT precisa chegar com o horário já corrigido.'),
    importSteps: [
      tk('Guarde o .fit no computador, junto da gravação (extraia o ZIP, se for o caso).'),
      tk('No Insta360 Studio (5.7.6 ou mais recente), abra a gravação original. Os arquivos de lentes ficam juntos; use o arquivo principal.'),
      tk('Abra o painel Stats (Dashboard) e importe manualmente o .fit desta gravação.'),
      tk('Se o Studio recusar o .fit, importe o .gpx deste clipe (alternativa gerada junto).'),
      tk('Confira os indicadores no começo e perto do fim. Exporte como vídeo plano.'),
    ],
    notes: [
      tk('Se o Studio não encontrar os dados no vídeo, o início do clipe no PaceTake não bate com o da gravação. Confira data, hora e segundos pelo nome do arquivo (VID_AAAAMMDD_HHMMSS), corrija em Conferir sincronização e gere de novo.'),
      tk('O Studio não tem correção de horário para Stats. Por isso este arquivo já sai com o ajuste aplicado; qualquer correção deve ser feita aqui no PaceTake.'),
      tk('A documentação do Studio não lista frequência cardíaca entre os dados exibidos. O campo segue no arquivo, mas pode não aparecer.'),
      tk('Vídeo com Stats deve ser exportado plano; 360° esférico com Stats não é suportado.'),
    ],
  },
];

export const destinationById = (id: DestinationId) => DESTINATIONS.find((d) => d.id === id)!;
