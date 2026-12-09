// Guias públicos por problema (RF-12, RF-17). Cada guia existe em português, inglês e espanhol, com o
// endereço no idioma. Passos e observações por editor vêm de src/core/destinations.ts (iguais aos do app).
import { MORE_GUIDES } from './guides-more';
import type { GuideDef, GuideId } from './types';

const prepare = (nameHint: { pt: string; en: string; es: string }, dest: { pt: string; en: string; es: string }) => [
  {
    pt: '[Abra o PaceTake](app) e adicione o arquivo FIT da atividade e os vídeos originais da câmera.',
    en: '[Open PaceTake](app) and add the activity FIT file and the original camera videos.',
    es: '[Abre PaceTake](app) y añade el archivo FIT de la actividad y los vídeos originales de la cámara.',
  },
  nameHint,
  {
    pt: `Escolha **${dest.pt}** como destino e, em **Baixar e usar**, baixe o arquivo de cada clipe.`,
    en: `Choose **${dest.en}** as the destination and, in **Download and use**, download the file for each clip.`,
    es: `Elige **${dest.es}** como destino y, en **Descargar y usar**, descarga el archivo de cada clip.`,
  },
];

export const GUIDES: GuideDef[] = [
  {
    id: 'dji-mimo',
    group: 'editors',
    dest: 'mimo',
    slug: { pt: 'dji-mimo-dados-do-relogio', en: 'dji-mimo-watch-data', es: 'dji-mimo-datos-del-reloj' },
    title: {
      pt: 'DJI Mimo: dados do relógio no vídeo, no tempo certo',
      en: 'DJI Mimo: your watch data on the video, in sync',
      es: 'DJI Mimo: datos del reloj en el vídeo, sincronizados',
    },
    description: {
      pt: 'Como preparar o arquivo FIT do relógio para cada clipe da câmera DJI e importar no painel de dados do DJI Mimo, com o horário certo e sem enviar arquivos.',
      en: 'How to prepare your watch FIT file for each DJI camera clip and import it into the DJI Mimo data panel, in sync and without uploading files.',
      es: 'Cómo preparar el archivo FIT del reloj para cada clip de la cámara DJI e importarlo en el panel de datos de DJI Mimo, sincronizado y sin subir archivos.',
    },
    h1: {
      pt: 'Como colocar os dados do relógio no vídeo do DJI Mimo',
      en: 'How to add your watch data to a video in DJI Mimo',
      es: 'Cómo poner los datos del reloj en un vídeo de DJI Mimo',
    },
    lead: {
      pt: 'Com um arquivo FIT da atividade, o painel de dados do DJI Mimo pode mostrar velocidade, frequência cardíaca, distância e altitude sobre o vídeo. O arquivo precisa começar junto com a gravação: o PaceTake recorta a atividade para cada clipe, com o início certo até o segundo.',
      en: 'With an activity FIT file, the DJI Mimo data panel can show speed, heart rate, distance and altitude over the video. The file has to start with the recording: PaceTake cuts the activity for each clip, with the start right to the second.',
      es: 'Con un archivo FIT de la actividad, el panel de datos de DJI Mimo puede mostrar velocidad, frecuencia cardiaca, distancia y altitud sobre el vídeo. El archivo tiene que empezar con la grabación: PaceTake recorta la actividad para cada clip, con el inicio exacto al segundo.',
    },
    card: {
      pt: 'Do relógio ao painel de dados do Mimo, clipe por clipe.',
      en: 'From your watch to the Mimo data panel, clip by clip.',
      es: 'Del reloj al panel de datos de Mimo, clip a clip.',
    },
    body: [
      { compat: 'mimo' },
      { h2: { pt: 'Antes de começar', en: 'Before you start', es: 'Antes de empezar' } },
      {
        ul: [
          {
            pt: 'A **filmagem original** da câmera, como saiu do cartão ou do app da câmera, não uma versão editada ou exportada.',
            en: 'The **original footage** from the camera, as it came off the card or the camera app, not an edited or exported version.',
            es: 'La **grabación original** de la cámara, tal como salió de la tarjeta o de la app de la cámara, no una versión editada o exportada.',
          },
          {
            pt: 'O **arquivo FIT** da atividade, exportado do relógio ou do app de treino.',
            en: 'The activity **FIT file**, exported from your watch or training app.',
            es: 'El **archivo FIT** de la actividad, exportado del reloj o de la app de entrenamiento.',
          },
        ],
      },
      { h2: { pt: '1. Prepare o arquivo no PaceTake', en: '1. Prepare the file in PaceTake', es: '1. Prepara el archivo en PaceTake' } },
      {
        ol: prepare({
          pt: 'Em **Conferir sincronização**, confira o início de cada clipe. Ele vem do nome original (`DJI_AAAAMMDDHHMMSS`) e dos metadados; o PaceTake só pede o que faltar.',
          en: 'In **Check sync**, check each clip start. It comes from the original name (`DJI_YYYYMMDDHHMMSS`) and the metadata; PaceTake only asks for what is missing.',
          es: 'En **Revisar sincronización**, revisa el inicio de cada clip. Viene del nombre original (`DJI_AAAAMMDDHHMMSS`) y de los metadatos; PaceTake solo pide lo que falte.',
        }, { pt: 'DJI Mimo', en: 'DJI Mimo', es: 'DJI Mimo' }),
      },
      { h2: { pt: '2. Importe no DJI Mimo', en: '2. Import it into DJI Mimo', es: '2. Impórtalo en DJI Mimo' } },
      { importSteps: 'mimo' },
      { h2: { pt: 'Se os dados não aparecerem', en: 'If the data does not show up', es: 'Si los datos no aparecen' } },
      { notes: 'mimo' },
    ],
    related: ['original-time', 'out-of-sync', 'insta360-app'],
  },
  {
    id: 'insta360-app',
    group: 'editors',
    dest: 'insta360-app',
    slug: { pt: 'insta360-app-stats-com-fit', en: 'insta360-app-stats-fit', es: 'insta360-app-stats-con-fit' },
    title: {
      pt: 'Insta360 App: Stats com o FIT do relógio, sincronizado',
      en: 'Insta360 app: Stats from your watch FIT file, in sync',
      es: 'App Insta360: Stats con el FIT del reloj, sincronizado',
    },
    description: {
      pt: 'Como usar os dados do relógio no Stats do app Insta360: um FIT (e um GPX alternativo) por gravação, com o início certo até o segundo, inclusive em vídeos 360°.',
      en: 'How to use your watch data in Insta360 app Stats: one FIT file (plus a GPX alternative) per recording, with the start right to the second, including 360° videos.',
      es: 'Cómo usar los datos del reloj en Stats de la app Insta360: un FIT (y un GPX alternativo) por grabación, con el inicio exacto al segundo, también en vídeos 360°.',
    },
    h1: {
      pt: 'Como usar os dados do relógio no Stats do app Insta360',
      en: 'How to use your watch data in Insta360 app Stats',
      es: 'Cómo usar los datos del reloj en Stats de la app Insta360',
    },
    lead: {
      pt: 'O Stats do app Insta360 coloca velocidade, frequência cardíaca, distância e outros dados sobre o vídeo. Se o arquivo não começa junto com a gravação, o app avisa que os dados não correspondem ao vídeo. O PaceTake prepara um arquivo por gravação, com o início certo até o segundo.',
      en: 'Insta360 app Stats puts speed, heart rate, distance and other data over the video. If the file does not start with the recording, the app warns that the data does not match the video. PaceTake prepares one file per recording, with the start right to the second.',
      es: 'Stats de la app Insta360 pone velocidad, frecuencia cardiaca, distancia y otros datos sobre el vídeo. Si el archivo no empieza con la grabación, la app avisa que los datos no corresponden al vídeo. PaceTake prepara un archivo por grabación, con el inicio exacto al segundo.',
    },
    card: {
      pt: 'FIT ou GPX por gravação, no celular, inclusive em 360°.',
      en: 'FIT or GPX per recording, on your phone, 360° included.',
      es: 'FIT o GPX por grabación, en el móvil, también en 360°.',
    },
    body: [
      { compat: 'insta360-app' },
      { h2: { pt: 'Antes de começar', en: 'Before you start', es: 'Antes de empezar' } },
      {
        ul: [
          {
            pt: 'A **gravação original** da câmera. Em 360°, os dois arquivos de lente (`_00_` e `_10_`) e a prévia LRV viram um clipe só no PaceTake.',
            en: 'The **original recording** from the camera. In 360°, the two lens files (`_00_` and `_10_`) and the LRV preview become a single clip in PaceTake.',
            es: 'La **grabación original** de la cámara. En 360°, los dos archivos de lente (`_00_` y `_10_`) y la vista previa LRV se convierten en un solo clip en PaceTake.',
          },
          {
            pt: 'O **arquivo FIT** da atividade, exportado do relógio ou do app de treino.',
            en: 'The activity **FIT file**, exported from your watch or training app.',
            es: 'El **archivo FIT** de la actividad, exportado del reloj o de la app de entrenamiento.',
          },
        ],
      },
      { h2: { pt: '1. Prepare o arquivo no PaceTake', en: '1. Prepare the file in PaceTake', es: '1. Prepara el archivo en PaceTake' } },
      {
        ol: prepare({
          pt: 'Em **Conferir sincronização**, confira o início de cada clipe. O app Insta360 mostra só hora e minuto; os segundos estão no nome original (`VID_AAAAMMDD_HHMMSS`), que o PaceTake lê sozinho.',
          en: 'In **Check sync**, check each clip start. The Insta360 app only shows hours and minutes; the seconds are in the original name (`VID_YYYYMMDD_HHMMSS`), which PaceTake reads on its own.',
          es: 'En **Revisar sincronización**, revisa el inicio de cada clip. La app Insta360 muestra solo hora y minuto; los segundos están en el nombre original (`VID_AAAAMMDD_HHMMSS`), que PaceTake lee solo.',
        }, { pt: 'Insta360 App', en: 'Insta360 App', es: 'Insta360 App' }),
      },
      { h2: { pt: '2. Importe no app Insta360', en: '2. Import it into the Insta360 app', es: '2. Impórtalo en la app Insta360' } },
      { importSteps: 'insta360-app' },
      { h2: { pt: 'Se o app recusar ou os dados não baterem', en: 'If the app rejects it or the data does not match', es: 'Si la app lo rechaza o los datos no coinciden' } },
      { notes: 'insta360-app' },
    ],
    related: ['original-time', 'out-of-sync', 'insta360-studio'],
  },
  {
    id: 'insta360-studio',
    group: 'editors',
    dest: 'insta360-studio',
    slug: { pt: 'insta360-studio-stats-com-fit', en: 'insta360-studio-stats-fit', es: 'insta360-studio-stats-con-fit' },
    title: {
      pt: 'Insta360 Studio: Stats com um FIT já no horário certo',
      en: 'Insta360 Studio: Stats with a FIT file already in sync',
      es: 'Insta360 Studio: Stats con un FIT ya sincronizado',
    },
    description: {
      pt: 'O Insta360 Studio não corrige o horário dos dados do Stats. Veja como gerar no PaceTake um FIT por gravação já ajustado e importar no computador.',
      en: 'Insta360 Studio does not correct the timing of Stats data. See how to build one already-adjusted FIT file per recording in PaceTake and import it on your computer.',
      es: 'Insta360 Studio no corrige la hora de los datos de Stats. Mira cómo generar en PaceTake un FIT por grabación ya ajustado e importarlo en el ordenador.',
    },
    h1: {
      pt: 'Como importar os dados do relógio no Insta360 Studio',
      en: 'How to import your watch data into Insta360 Studio',
      es: 'Cómo importar los datos del reloj en Insta360 Studio',
    },
    lead: {
      pt: 'O Insta360 Studio, no computador, também mostra Stats sobre o vídeo, mas não tem correção de horário para esses dados: o arquivo precisa chegar certo. O PaceTake aplica o ajuste entre os relógios antes de gerar o FIT de cada gravação.',
      en: 'Insta360 Studio, on your computer, also shows Stats over the video, but it has no time correction for that data: the file has to arrive right. PaceTake applies the clock adjustment before building the FIT file for each recording.',
      es: 'Insta360 Studio, en el ordenador, también muestra Stats sobre el vídeo, pero no tiene corrección de hora para esos datos: el archivo tiene que llegar bien. PaceTake aplica el ajuste entre relojes antes de generar el FIT de cada grabación.',
    },
    card: {
      pt: 'No computador, com o ajuste já aplicado no arquivo.',
      en: 'On your computer, with the adjustment already in the file.',
      es: 'En el ordenador, con el ajuste ya aplicado en el archivo.',
    },
    body: [
      { compat: 'insta360-studio' },
      { h2: { pt: '1. Prepare o arquivo no PaceTake', en: '1. Prepare the file in PaceTake', es: '1. Prepara el archivo en PaceTake' } },
      {
        ol: prepare({
          pt: 'Em **Conferir sincronização**, confira o início de cada clipe e, se a câmera e o relógio não batem, ajuste a diferença ali: o Studio não tem como corrigir depois.',
          en: 'In **Check sync**, check each clip start and, if the camera and the watch disagree, set the difference there: Studio cannot fix it later.',
          es: 'En **Revisar sincronización**, revisa el inicio de cada clip y, si la cámara y el reloj no coinciden, ajusta la diferencia ahí: Studio no puede corregirlo después.',
        }, { pt: 'Insta360 Studio', en: 'Insta360 Studio', es: 'Insta360 Studio' }),
      },
      { h2: { pt: '2. Importe no Insta360 Studio', en: '2. Import it into Insta360 Studio', es: '2. Impórtalo en Insta360 Studio' } },
      { importSteps: 'insta360-studio' },
      { h2: { pt: 'Se os dados não aparecerem', en: 'If the data does not show up', es: 'Si los datos no aparecen' } },
      { notes: 'insta360-studio' },
    ],
    related: ['out-of-sync', 'original-time', 'insta360-app'],
  },
  {
    id: 'original-time',
    group: 'sync',
    slug: { pt: 'horario-original-do-video', en: 'original-recording-time', es: 'hora-original-del-video' },
    title: {
      pt: 'Como achar o horário original de gravação de um vídeo',
      en: 'How to find the original recording time of a video',
      es: 'Cómo encontrar la hora original de grabación de un vídeo',
    },
    description: {
      pt: 'Onde ver a data e a hora com segundos em que um vídeo DJI ou Insta360 começou, por que a galeria do celular engana e como informar o horário no PaceTake.',
      en: 'Where to see the date and time, with seconds, when a DJI or Insta360 video started, why the phone gallery misleads, and how to enter the time in PaceTake.',
      es: 'Dónde ver la fecha y la hora con segundos en que empezó un vídeo DJI o Insta360, por qué la galería del móvil engaña y cómo indicar la hora en PaceTake.',
    },
    h1: {
      pt: 'Como achar o horário original de gravação de um vídeo',
      en: 'How to find the original recording time of a video',
      es: 'Cómo encontrar la hora original de grabación de un vídeo',
    },
    lead: {
      pt: 'Para sincronizar os dados do relógio, o PaceTake precisa do início exato de cada vídeo, com segundos. Nos arquivos originais da câmera, ele lê sozinho. Quando o arquivo passou pela galeria do celular ou por outro app, este é o caminho mais seguro.',
      en: 'To sync your watch data, PaceTake needs the exact start of each video, with seconds. In the original camera files, it reads it on its own. When the file went through the phone gallery or another app, this is the safest way.',
      es: 'Para sincronizar los datos del reloj, PaceTake necesita el inicio exacto de cada vídeo, con segundos. En los archivos originales de la cámara, lo lee solo. Cuando el archivo pasó por la galería del móvil o por otra app, este es el camino más seguro.',
    },
    card: {
      pt: 'Data e hora com segundos, sem cair na data da galeria.',
      en: 'Date and time with seconds, without falling for the gallery date.',
      es: 'Fecha y hora con segundos, sin caer en la fecha de la galería.',
    },
    body: [
      { h2: { pt: 'Use o app da câmera, não a galeria', en: 'Use the camera app, not the gallery', es: 'Usa la app de la cámara, no la galería' } },
      {
        p: {
          pt: '**Veja a data e o horário no app da câmera** (DJI Mimo ou Insta360), **não na galeria do celular**. A galeria mostra quando o vídeo foi salvo ou exportado no celular, que pode ser outro dia e outro horário. **Os segundos importam:** o app da câmera pode mostrar só hora e minuto, mas o nome original do arquivo traz a hora completa.',
          en: '**Check the date and time in the camera app** (DJI Mimo or Insta360), **not in the phone gallery**. The gallery shows when the video was saved or exported on the phone, which can be a different day and time. **Seconds matter:** the camera app may show only hours and minutes, but the original file name has the full time.',
          es: '**Mira la fecha y la hora en la app de la cámara** (DJI Mimo o Insta360), **no en la galería del móvil**. La galería muestra cuándo se guardó o exportó el vídeo en el móvil, que puede ser otro día y otra hora. **Los segundos importan:** la app de la cámara puede mostrar solo hora y minuto, pero el nombre original del archivo trae la hora completa.',
        },
      },
      { h2: { pt: 'O nome original traz data e hora com segundos', en: 'The original name carries date and time with seconds', es: 'El nombre original trae fecha y hora con segundos' } },
      {
        ul: [
          {
            pt: 'DJI: `DJI_20261128114126_0001_D.MP4` começou em 28/11/2026 às 11:41:26 (AAAAMMDDHHMMSS).',
            en: 'DJI: `DJI_20261128114126_0001_D.MP4` started on 28/11/2026 at 11:41:26 (YYYYMMDDHHMMSS).',
            es: 'DJI: `DJI_20261128114126_0001_D.MP4` empezó el 28/11/2026 a las 11:41:26 (AAAAMMDDHHMMSS).',
          },
          {
            pt: 'Insta360: `VID_20260912_120737_00_002.insv` começou em 12/09/2026 às 12:07:37 (AAAAMMDD_HHMMSS).',
            en: 'Insta360: `VID_20260912_120737_00_002.insv` started on 12/09/2026 at 12:07:37 (YYYYMMDD_HHMMSS).',
            es: 'Insta360: `VID_20260912_120737_00_002.insv` empezó el 12/09/2026 a las 12:07:37 (AAAAMMDD_HHMMSS).',
          },
          {
            pt: 'É a hora do relógio da câmera, no fuso em que ela estava configurada.',
            en: 'It is the camera clock time, in the time zone the camera was set to.',
            es: 'Es la hora del reloj de la cámara, en la zona horaria en que estaba configurada.',
          },
        ],
      },
      { h2: { pt: 'No app Insta360', en: 'In the Insta360 app', es: 'En la app Insta360' } },
      { figure: 'insta360-info' },
      {
        ol: [
          {
            pt: 'No álbum do app, abra o vídeo original e toque no ícone de ajustes no topo.',
            en: "In the app's album, open the original video and tap the settings icon at the top.",
            es: 'En el álbum de la app, abre el vídeo original y toca el icono de ajustes arriba.',
          },
          { pt: 'Abra a aba **Informações do arquivo**.', en: 'Open the **File information** tab.', es: 'Abre la pestaña **Información del archivo**.' },
          {
            pt: 'A data em Informação Dispositivo mostra só hora e minuto. Use o **Nome do arquivo**: depois de VID_ vêm a data (AAAAMMDD) e a hora (HHMMSS).',
            en: 'The date under device info shows only hours and minutes. Use the **File name**: after VID_ come the date (YYYYMMDD) and the time (HHMMSS).',
            es: 'La fecha en la información del dispositivo muestra solo hora y minuto. Usa el **Nombre del archivo**: después de VID_ vienen la fecha (AAAAMMDD) y la hora (HHMMSS).',
          },
        ],
      },
      {
        p: {
          pt: 'No DJI Mimo, abra o vídeo original no álbum e veja as informações do arquivo: o nome original (`DJI_…`) traz a data e a hora com segundos.',
          en: 'In DJI Mimo, open the original video in the album and check the file info: the original name (`DJI_…`) has the date and time with seconds.',
          es: 'En DJI Mimo, abre el vídeo original en el álbum y mira la información del archivo: el nombre original (`DJI_…`) trae la fecha y la hora con segundos.',
        },
      },
      { h2: { pt: 'Como informar o horário no PaceTake', en: 'How to enter the time in PaceTake', es: 'Cómo indicar la hora en PaceTake' } },
      {
        ol: [
          {
            pt: 'Em **Conferir sincronização**, escolha o clipe na lista. Os clipes que esperam horário aparecem primeiro.',
            en: 'In **Check sync**, pick the clip in the list. Clips waiting for a time come first.',
            es: 'En **Revisar sincronización**, elige el clip en la lista. Los clips que esperan hora aparecen primero.',
          },
          {
            pt: 'Cole o nome original no campo **Nome original do arquivo**: a data e a hora, com segundos, são preenchidas sozinhas.',
            en: 'Paste the original name into **Original file name**: the date and time, with seconds, are filled in for you.',
            es: 'Pega el nombre original en **Nombre original del archivo**: la fecha y la hora, con segundos, se completan solas.',
          },
          {
            pt: 'Sem o nome original, preencha **Dia da gravação (data)**, **Horário de início da gravação** com segundos e **Fuso da gravação**.',
            en: 'Without the original name, fill in **Recording day (date)**, **Recording start time** with seconds and **Recording time zone**.',
            es: 'Sin el nombre original, completa **Día de la grabación (fecha)**, **Hora de inicio de la grabación** con segundos y **Zona horaria de la grabación**.',
          },
          {
            pt: 'Toque em **Aplicar horário**. Para mudar depois, use **Alterar data ou horário** no clipe.',
            en: 'Tap **Apply time**. To change it later, use **Change date or time** on the clip.',
            es: 'Toca **Aplicar hora**. Para cambiarla después, usa **Cambiar fecha u hora** en el clip.',
          },
        ],
      },
      {
        callout: {
          pt: 'Um vídeo que você não tem como abrir no navegador pode entrar por **Cadastro manual**, em **Adicionar arquivos**, com nome, início e duração.',
          en: 'A video you cannot open in the browser can be added through **Manual entry**, in **Add files**, with a name, start and duration.',
          es: 'Un vídeo que no puedes abrir en el navegador puede entrar por **Registro manual**, en **Añadir archivos**, con nombre, inicio y duración.',
        },
      },
      { h2: { pt: 'Fuso e horário de verão', en: 'Time zone and daylight saving time', es: 'Zona horaria y horario de verano' } },
      {
        p: {
          pt: 'Informe o fuso em que a câmera gravou, mesmo que o relógio esportivo estivesse em outro. Em dias de mudança de horário de verão, o PaceTake pede uma decisão quando o horário digitado não existe ou se repete.',
          en: 'Enter the time zone the camera recorded in, even if the sports watch was set to another one. On daylight saving change days, PaceTake asks you to decide when the time you typed does not exist or happens twice.',
          es: 'Indica la zona horaria en que grabó la cámara, aunque el reloj deportivo estuviera en otra. En días de cambio de horario de verano, PaceTake te pide decidir cuando la hora escrita no existe o se repite.',
        },
      },
    ],
    related: ['out-of-sync', 'insta360-app', 'dji-mimo'],
  },
  {
    id: 'out-of-sync',
    group: 'sync',
    slug: { pt: 'dados-fora-de-sincronia', en: 'data-out-of-sync', es: 'datos-desincronizados' },
    title: {
      pt: 'Dados fora de sincronia no vídeo: causas e como ajustar',
      en: 'Data out of sync with the video: causes and fixes',
      es: 'Datos desincronizados en el vídeo: causas y cómo ajustar',
    },
    description: {
      pt: 'Frequência cardíaca ou velocidade adiantadas ou atrasadas no vídeo? Veja as causas mais comuns e como ajustar a diferença entre a câmera e o relógio no PaceTake.',
      en: 'Heart rate or speed ahead of or behind the video? See the most common causes and how to adjust the difference between camera and watch in PaceTake.',
      es: '¿Frecuencia cardiaca o velocidad adelantadas o atrasadas en el vídeo? Mira las causas más comunes y cómo ajustar la diferencia entre la cámara y el reloj en PaceTake.',
    },
    h1: {
      pt: 'Os dados aparecem adiantados ou atrasados no vídeo?',
      en: 'Is the data ahead of or behind the video?',
      es: '¿Los datos aparecen adelantados o atrasados en el vídeo?',
    },
    lead: {
      pt: 'Quando a frequência cardíaca sobe antes da subida aparecer no vídeo, ou a velocidade só muda depois da largada, os dados estão deslocados. As causas mais comuns têm correção simples.',
      en: 'When the heart rate climbs before the hill shows up in the video, or the speed only changes after the start, the data is shifted. The most common causes have simple fixes.',
      es: 'Cuando la frecuencia cardiaca sube antes de que la subida aparezca en el vídeo, o la velocidad solo cambia después de la salida, los datos están desplazados. Las causas más comunes tienen una corrección sencilla.',
    },
    card: {
      pt: 'Causas comuns e o ajuste entre a câmera e o relógio.',
      en: 'Common causes and the camera to watch adjustment.',
      es: 'Causas comunes y el ajuste entre la cámara y el reloj.',
    },
    body: [
      { h2: { pt: '1. O início do vídeo está errado', en: '1. The video start is wrong', es: '1. El inicio del vídeo está mal' } },
      {
        p: {
          pt: 'A data da galeria do celular ou um horário sem segundos deslocam tudo. Confira pelo nome original do arquivo: veja [como achar o horário original](guide:original-time).',
          en: 'The phone gallery date or a time without seconds shifts everything. Check it against the original file name: see [how to find the original time](guide:original-time).',
          es: 'La fecha de la galería del móvil o una hora sin segundos desplazan todo. Compruébalo con el nombre original del archivo: mira [cómo encontrar la hora original](guide:original-time).',
        },
      },
      { h2: { pt: '2. Os relógios da câmera e do relógio esportivo não batem', en: '2. The camera clock and the watch disagree', es: '2. Los relojes de la cámara y del reloj deportivo no coinciden' } },
      {
        p: {
          pt: 'Câmeras costumam adiantar ou atrasar alguns segundos. Em **Conferir sincronização**, use **Ajuste entre relógios** uma vez: o ajuste global vale para todos os clipes. Um clipe que precise de outro valor ganha uma **exceção de ajuste** só dele.',
          en: 'Cameras often run a few seconds fast or slow. In **Check sync**, use **Clock adjustment** once: the global adjustment applies to every clip. A clip that needs another value gets its own **adjustment exception**.',
          es: 'Las cámaras suelen adelantarse o atrasarse algunos segundos. En **Revisar sincronización**, usa **Ajuste entre relojes** una vez: el ajuste global vale para todos los clips. Un clip que necesite otro valor recibe su propia **excepción de ajuste**.',
        },
      },
      {
        callout: {
          pt: 'Dica: escolha um momento fácil de ver no vídeo e nos dados, como a largada, uma parada ou uma curva, e use **Calcular o ajuste por um acontecimento**.',
          en: 'Tip: pick a moment that is easy to see in both the video and the data, such as the start, a stop or a turn, and use **Calculate the adjustment from a moment**.',
          es: 'Consejo: elige un momento fácil de ver en el vídeo y en los datos, como la salida, una parada o una curva, y usa **Calcular el ajuste por un momento**.',
        },
      },
      { h2: { pt: '3. O vídeo começa antes ou termina depois da atividade', en: '3. The video starts before or ends after the activity', es: '3. El vídeo empieza antes o termina después de la actividad' } },
      {
        p: {
          pt: 'Se você começou a gravar antes de iniciar o relógio, esse trecho fica sem dados. O PaceTake mostra a **cobertura parcial** (por exemplo, "os primeiros 3 s estão sem dados"), nunca inventa valores e deixa você gerar com os dados disponíveis.',
          en: 'If you started recording before starting the watch, that part has no data. PaceTake shows the **partial coverage** (for example, "the first 3 s have no data"), never makes values up, and lets you generate with the available data.',
          es: 'Si empezaste a grabar antes de iniciar el reloj, ese tramo queda sin datos. PaceTake muestra la **cobertura parcial** (por ejemplo, "los primeros 3 s no tienen datos"), nunca inventa valores y te deja generar con los datos disponibles.',
        },
      },
      { h2: { pt: '4. O ajuste foi aplicado duas vezes', en: '4. The adjustment was applied twice', es: '4. El ajuste se aplicó dos veces' } },
      {
        p: {
          pt: 'O arquivo do PaceTake já sai com o ajuste aplicado. Não use também a correção de horário do editor; se algo estiver fora do lugar, ajuste no PaceTake e gere de novo.',
          en: 'The PaceTake file already has the adjustment applied. Do not also use the editor time correction; if something is off, adjust it in PaceTake and generate again.',
          es: 'El archivo de PaceTake ya sale con el ajuste aplicado. No uses también la corrección de hora del editor; si algo está fuera de lugar, ajústalo en PaceTake y genera de nuevo.',
        },
      },
      { h2: { pt: '5. O vídeo foi editado ou mudou de velocidade', en: '5. The video was edited or its speed changed', es: '5. El vídeo se editó o cambió de velocidad' } },
      {
        p: {
          pt: 'Versões exportadas por outros apps, câmera lenta e timelapse mudam o tempo do vídeo. Use a filmagem original; o PaceTake avisa quando encontra sinais de vídeo editado. Isso vale também para o DJI Mimo: segundo a DJI, um vídeo já exportado pelo Mimo (dji_export_…) muda de hora, e o Mimo recusa os dados com a mensagem de tempo incompatível com a gravação. Aplique o painel no clipe aberto pelo álbum da câmera.',
          en: 'Versions exported by other apps, slow motion and timelapse change video time. Use the original footage; PaceTake warns you when it finds signs of an edited video. This also applies to DJI Mimo: according to DJI, a video already exported by Mimo (dji_export_…) gets a new time, and Mimo rejects the data with the message about time incompatible with the recording. Add the dashboard to the clip opened from the camera album.',
          es: 'Las versiones exportadas por otras apps, la cámara lenta y el timelapse cambian el tiempo del vídeo. Usa la grabación original; PaceTake avisa cuando encuentra señales de vídeo editado. Esto vale también para DJI Mimo: según DJI, un vídeo ya exportado por Mimo (dji_export_…) cambia de hora, y Mimo rechaza los datos con el mensaje de tiempo incompatible con la grabación. Añade el panel al clip abierto desde el álbum de la cámara.',
        },
      },
    ],
    related: ['original-time', 'dji-mimo', 'insta360-app'],
  },
];

GUIDES.push(...MORE_GUIDES);

export const guideById = (id: GuideId) => GUIDES.find((g) => g.id === id)!;
export const GUIDE_DIR = { pt: 'guias/', en: 'en/guides/', es: 'es/guias/' } as const;
