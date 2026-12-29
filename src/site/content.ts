// Textos do site público em português, inglês e espanhol (RF-12, RF-15, RF-17).
// Os passos de importação, as observações por editor e a matriz de compatibilidade vêm do app
// (src/core/destinations.ts e src/core/compat.ts), para o site e o app dizerem a mesma coisa.
import type { Tri } from './types';

export const UI = {
  skip: { pt: 'Pular para o conteúdo', en: 'Skip to content', es: 'Saltar al contenido' },
  home: { pt: 'PaceTake, início', en: 'PaceTake home', es: 'PaceTake, inicio' },
  nav: { pt: 'Principal', en: 'Main', es: 'Principal' },
  guides: { pt: 'Guias', en: 'Guides', es: 'Guías' },
  compatibility: { pt: 'Compatibilidade', en: 'Compatibility', es: 'Compatibilidad' },
  privacy: { pt: 'Privacidade', en: 'Privacy', es: 'Privacidad' },
  support: { pt: 'Apoie o PaceTake', en: 'Support PaceTake', es: 'Apoya PaceTake' },
  language: { pt: 'Idioma', en: 'Language', es: 'Idioma' },
  cta: { pt: 'Abrir o PaceTake', en: 'Open PaceTake', es: 'Abrir PaceTake' },
  ctaNote: { pt: 'Grátis · sem cadastro · seus arquivos não saem do aparelho', en: 'Free · no sign-up · your files stay on your device', es: 'Gratis · sin registro · tus archivos no salen del dispositivo' },
  footTagline: {
    pt: 'Sincroniza o FIT do relógio com vídeos DJI e Insta360. Gratuito, e os arquivos são processados no seu navegador.',
    en: 'Syncs your watch FIT file with DJI and Insta360 videos. Free, and files are processed in your browser.',
    es: 'Sincroniza el FIT del reloj con vídeos DJI e Insta360. Gratuito, y los archivos se procesan en tu navegador.',
  },
  footLinks: { pt: 'Links do site', en: 'Site links', es: 'Enlaces del sitio' },
  updated: { pt: 'Atualizado em {date}', en: 'Updated {date}', es: 'Actualizado el {date}' },
  related: { pt: 'Outros guias', en: 'More guides', es: 'Más guías' },
  allGuides: { pt: 'Todos os guias', en: 'All guides', es: 'Todas las guías' },
  readGuide: { pt: 'Ler o guia', en: 'Read the guide', es: 'Leer la guía' },
  compatStatus: { pt: 'Situação no {dest}', en: 'Status in {dest}', es: 'Estado en {dest}' },
  seeMatrix: { pt: 'Ver a matriz de compatibilidade', en: 'See the compatibility matrix', es: 'Ver la matriz de compatibilidad' },
  ad: { pt: 'Publicidade', en: 'Advertisement', es: 'Publicidad' },
  adAsk: {
    pt: 'Este espaço pode mostrar anúncios do Google, que usam cookies. O guia continua completo sem eles, e nada do PaceTake (arquivos, horários ou rotas) é compartilhado.',
    en: 'This space can show Google ads, which use cookies. The guide is complete without them, and nothing from PaceTake (files, times or routes) is shared.',
    es: 'Este espacio puede mostrar anuncios de Google, que usan cookies. La guía está completa sin ellos, y no se comparte nada de PaceTake (archivos, horas ni rutas).',
  },
  adAllow: { pt: 'Mostrar anúncios', en: 'Show ads', es: 'Mostrar anuncios' },
  adDeny: { pt: 'Não, obrigado', en: 'No, thanks', es: 'No, gracias' },
  adOff: { pt: 'Anúncios desativados.', en: 'Ads turned off.', es: 'Anuncios desactivados.' },
  adChange: { pt: 'Mudar', en: 'Change', es: 'Cambiar' },
  gaAskH: { pt: 'Podemos usar cookies de estatística?', en: 'Can we use statistics cookies?', es: '¿Podemos usar cookies de estadística?' },
  gaAsk: {
    pt: 'O site usa o Google Analytics para saber quais páginas ajudam mais. Os cookies só entram com a sua permissão. Se você recusar, a contagem é desligada. Seus arquivos nunca são enviados.',
    en: 'The site uses Google Analytics to learn which pages help most. Cookies are only used with your permission. If you decline, counting is turned off. Your files are never sent.',
    es: 'El sitio usa Google Analytics para saber qué páginas ayudan más. Las cookies solo se usan con tu permiso. Si lo rechazas, el conteo se desactiva. Tus archivos nunca se envían.',
  },
  gaMore: { pt: 'Saiba mais', en: 'Learn more', es: 'Más información' },
  gaAllow: { pt: 'Permitir', en: 'Allow', es: 'Permitir' },
  crumbs: { pt: 'Você está em', en: 'Breadcrumb', es: 'Estás en' },
  about: { pt: 'Sobre', en: 'About', es: 'Acerca de' },
  contact: { pt: 'Contato', en: 'Contact', es: 'Contacto' },
  terms: { pt: 'Termos de uso', en: 'Terms of use', es: 'Términos de uso' },
  seeAllGuides: { pt: 'Ver todos os guias', en: 'See all guides', es: 'Ver todas las guías' },
  trademarks: {
    pt: 'DJI, DJI Mimo, Insta360, Garmin, Strava, COROS, Polar, Suunto e Apple Watch são marcas dos seus respectivos donos. O PaceTake é um projeto independente, sem vínculo com essas empresas.',
    en: 'DJI, DJI Mimo, Insta360, Garmin, Strava, COROS, Polar, Suunto and Apple Watch are trademarks of their respective owners. PaceTake is an independent project with no affiliation to these companies.',
    es: 'DJI, DJI Mimo, Insta360, Garmin, Strava, COROS, Polar, Suunto y Apple Watch son marcas de sus respectivos dueños. PaceTake es un proyecto independiente, sin vínculo con estas empresas.',
  },
  byline: { pt: 'Por {owner}', en: 'By {owner}', es: 'Por {owner}' },
  ownerFallback: { pt: 'equipe PaceTake', en: 'the PaceTake team', es: 'el equipo de PaceTake' },
  shotCaption: {
    pt: 'Captura de tela do app Insta360 no Android, recortada e com marcações. Os nomes e a posição dos botões podem mudar conforme a versão do app.',
    en: 'Screenshot of the Insta360 app on Android, cropped and annotated. Button names and positions may change with the app version.',
    es: 'Captura de pantalla de la app Insta360 en Android, recortada y con marcas. Los nombres y la posición de los botones pueden cambiar según la versión de la app.',
  },
} satisfies Record<string, Tri>;

export const HOME = {
  title: {
    pt: 'PaceTake: dados do relógio no vídeo da DJI e da Insta360',
    en: 'PaceTake: watch data on your DJI and Insta360 videos',
    es: 'PaceTake: datos del reloj en tus vídeos DJI e Insta360',
  },
  description: {
    pt: 'Sincronize o arquivo FIT do relógio com vídeos DJI e Insta360 para usar no DJI Mimo, no Insta360 App e no Insta360 Studio. Grátis, sem cadastro e sem enviar arquivos.',
    en: 'Sync your watch FIT file with DJI and Insta360 videos for DJI Mimo, the Insta360 app and Insta360 Studio. Free, no sign-up, and nothing is uploaded.',
    es: 'Sincroniza el archivo FIT del reloj con vídeos DJI e Insta360 para usarlo en DJI Mimo, la app Insta360 e Insta360 Studio. Gratis, sin registro y sin subir archivos.',
  },
  h1: { pt: 'Sua atividade, no tempo do vídeo.', en: 'Your activity, in video time.', es: 'Tu actividad, al tiempo del vídeo.' },
  lead: {
    pt: 'O PaceTake prepara o arquivo FIT do seu relógio para cada clipe da câmera, com o início certo até o segundo, para mostrar velocidade, frequência cardíaca, distância e altitude no DJI Mimo, no Insta360 App ou no Insta360 Studio.',
    en: 'PaceTake prepares your watch FIT file for each camera clip, with the start right to the second, so DJI Mimo, the Insta360 app or Insta360 Studio can show speed, heart rate, distance and altitude.',
    es: 'PaceTake prepara el archivo FIT de tu reloj para cada clip de la cámara, con el inicio exacto al segundo, para mostrar velocidad, frecuencia cardiaca, distancia y altitud en DJI Mimo, la app Insta360 o Insta360 Studio.',
  },
  figActivity: { pt: 'Atividade', en: 'Activity', es: 'Actividad' },
  figClips: { pt: 'Clipes', en: 'Clips', es: 'Clips' },
  figCaption: {
    pt: 'Cada clipe recebe só o trecho dele da atividade, já com o ajuste entre os relógios.',
    en: 'Each clip gets only its own slice of the activity, with the clock adjustment already applied.',
    es: 'Cada clip recibe solo su tramo de la actividad, ya con el ajuste entre relojes.',
  },
  howH: { pt: 'Como funciona', en: 'How it works', es: 'Cómo funciona' },
  steps: [
    {
      h: { pt: 'Adicione os arquivos', en: 'Add your files', es: 'Añade los archivos' },
      p: {
        pt: 'O FIT da atividade, exportado do relógio ou do app de treino, e os vídeos originais da câmera. O início de cada vídeo é lido do nome original e dos metadados.',
        en: 'The activity FIT file, exported from your watch or training app, and the original camera videos. Each video start is read from the original name and the metadata.',
        es: 'El FIT de la actividad, exportado del reloj o de la app de entrenamiento, y los vídeos originales de la cámara. El inicio de cada vídeo se lee del nombre original y de los metadatos.',
      },
    },
    {
      h: { pt: 'Confira a sincronização', en: 'Check the sync', es: 'Revisa la sincronización' },
      p: {
        pt: 'Veja cada clipe na linha do tempo da atividade. Só pedimos o que não deu para ler, como o fuso ou um horário, e você ajusta a diferença entre os relógios se precisar.',
        en: 'See each clip on the activity timeline. We only ask for what could not be read, such as the time zone or a time, and you can adjust the difference between clocks if needed.',
        es: 'Ve cada clip en la línea de tiempo de la actividad. Solo pedimos lo que no se pudo leer, como la zona horaria o una hora, y ajustas la diferencia entre relojes si hace falta.',
      },
    },
    {
      h: { pt: 'Baixe e use', en: 'Download and use', es: 'Descarga y usa' },
      p: {
        pt: 'Um arquivo FIT por gravação, validado e com o ajuste aplicado, e o passo a passo para importar no editor que você usa.',
        en: 'One FIT file per recording, validated and with the adjustment applied, plus the steps to import it into the editor you use.',
        es: 'Un archivo FIT por grabación, validado y con el ajuste aplicado, y los pasos para importarlo en el editor que usas.',
      },
    },
  ],
  usesH: { pt: 'Exemplos de uso', en: 'Examples', es: 'Ejemplos de uso' },
  uses: [
    {
      h: { pt: 'Corrida com a câmera no peito', en: 'Running with a chest-mounted camera', es: 'Carrera con la cámara en el pecho' },
      p: { pt: 'Ritmo e frequência cardíaca sobre o vídeo do treino ou da prova.', en: 'Pace and heart rate over the video of your run or race.', es: 'Ritmo y frecuencia cardiaca sobre el vídeo del entrenamiento o de la carrera.' },
    },
    {
      h: { pt: 'Pedal com a Insta360 no capacete', en: 'Riding with an Insta360 on the helmet', es: 'Bici con la Insta360 en el casco' },
      p: { pt: 'Velocidade, distância e altitude no vídeo reenquadrado da gravação 360°.', en: 'Speed, distance and altitude on the reframed video of your 360° recording.', es: 'Velocidad, distancia y altitud en el vídeo reencuadrado de la grabación 360°.' },
    },
    {
      h: { pt: 'Trilha com vários clipes', en: 'A hike with many clips', es: 'Ruta con varios clips' },
      p: { pt: 'Cada gravação do dia recebe só o trecho dela da atividade, num arquivo próprio.', en: 'Each recording of the day gets only its own part of the activity, in its own file.', es: 'Cada grabación del día recibe solo su parte de la actividad, en su propio archivo.' },
    },
    {
      h: { pt: 'Câmera com o relógio errado', en: 'A camera with the wrong clock', es: 'Cámara con el reloj mal' },
      p: { pt: 'Ajuste a diferença uma vez e ela vale para todos os clipes; um clipe diferente ganha uma exceção.', en: 'Set the difference once and it applies to every clip; a clip that differs gets its own exception.', es: 'Ajusta la diferencia una vez y vale para todos los clips; un clip distinto recibe su propia excepción.' },
    },
  ],
  destH: { pt: 'Editores de vídeo', en: 'Video editors', es: 'Editores de vídeo' },
  destLead: {
    pt: 'Para cada editor, o PaceTake gera o arquivo no formato e no horário que ele espera. A situação de cada um vem de testes reais de importação.',
    en: 'For each editor, PaceTake builds the file in the format and timing it expects. Each status comes from real import tests.',
    es: 'Para cada editor, PaceTake genera el archivo en el formato y el horario que espera. El estado de cada uno viene de pruebas reales de importación.',
  },
  privacyH: { pt: 'Seus arquivos não saem do aparelho', en: 'Your files stay on your device', es: 'Tus archivos no salen del dispositivo' },
  privacyP: {
    pt: 'O FIT e os vídeos são lidos no navegador. Nada é enviado para servidores: nem arquivos, nem rotas, nem horários. Não há cadastro, e fechar a página apaga o projeto.',
    en: 'The FIT file and the videos are read in your browser. Nothing is sent to servers: no files, routes or times. There is no sign-up, and closing the page deletes the project.',
    es: 'El FIT y los vídeos se leen en el navegador. No se envía nada a servidores: ni archivos, ni rutas, ni horas. No hay registro, y cerrar la página borra el proyecto.',
  },
  privacyLink: { pt: 'Como tratamos a privacidade', en: 'How we handle privacy', es: 'Cómo tratamos la privacidad' },
  freeH: { pt: 'Gratuito', en: 'Free', es: 'Gratuito' },
  freeP: {
    pt: 'Sincronização, arquivos FIT e GPX e diagnóstico são gratuitos, sem limite de uso e sem versão paga.',
    en: 'Syncing, FIT and GPX files and diagnostics are free, with no usage limit and no paid version.',
    es: 'La sincronización, los archivos FIT y GPX y el diagnóstico son gratuitos, sin límite de uso y sin versión de pago.',
  },
  guidesH: { pt: 'Guias', en: 'Guides', es: 'Guías' },
  finalH: { pt: 'Pronto para sincronizar?', en: 'Ready to sync?', es: '¿Listo para sincronizar?' },
} as const;

export const COMPAT_PAGE = {
  title: {
    pt: 'Compatibilidade do PaceTake: editores, câmeras e testes',
    en: 'PaceTake compatibility: editors, cameras and tests',
    es: 'Compatibilidad de PaceTake: editores, cámaras y pruebas',
  },
  description: {
    pt: 'O que já foi testado em importação real no DJI Mimo, no Insta360 App e no Insta360 Studio, o que está em teste e o que não é suportado, com alternativas.',
    en: 'What has been tested with real imports in DJI Mimo, the Insta360 app and Insta360 Studio, what is being tested and what is not supported, with alternatives.',
    es: 'Qué se probó con importaciones reales en DJI Mimo, la app Insta360 e Insta360 Studio, qué está en pruebas y qué no es compatible, con alternativas.',
  },
  h1: { pt: 'Compatibilidade', en: 'Compatibility', es: 'Compatibilidad' },
  lead: {
    pt: 'Um editor só aparece como homologado depois de importar o arquivo de verdade e conferir os dados no começo, no meio e no fim do vídeo. Gerar um FIT válido não basta.',
    en: 'An editor is only listed as verified after a real import, with the data checked at the start, middle and end of the video. Producing a valid FIT file is not enough.',
    es: 'Un editor solo aparece como homologado después de importar el archivo de verdad y revisar los datos al principio, en el medio y al final del vídeo. Generar un FIT válido no basta.',
  },
  legendH: { pt: 'O que cada situação quer dizer', en: 'What each status means', es: 'Qué significa cada estado' },
  legend: {
    homologado: {
      pt: 'importação real aceita, com os dados conferidos no começo, no meio e no fim do vídeo.',
      en: 'real import accepted, with the data checked at the start, middle and end of the video.',
      es: 'importación real aceptada, con los datos revisados al principio, en el medio y al final del vídeo.',
    },
    'em-teste': {
      pt: 'há testes reais em andamento; ainda pode falhar.',
      en: 'real tests are in progress; it may still fail.',
      es: 'hay pruebas reales en curso; todavía puede fallar.',
    },
    'nao-testado': {
      pt: 'o arquivo segue o formato documentado, mas ninguém confirmou a importação ainda.',
      en: 'the file follows the documented format, but no one has confirmed the import yet.',
      es: 'el archivo sigue el formato documentado, pero nadie confirmó la importación todavía.',
    },
    'nao-suportado': {
      pt: 'não funciona; veja a alternativa.',
      en: 'does not work; see the alternative.',
      es: 'no funciona; mira la alternativa.',
    },
  },
  editorsH: { pt: 'Por editor', en: 'By editor', es: 'Por editor' },
  colEditor: { pt: 'Editor', en: 'Editor', es: 'Editor' },
  colPlatform: { pt: 'Onde roda', en: 'Runs on', es: 'Dónde funciona' },
  colStatus: { pt: 'Situação', en: 'Status', es: 'Estado' },
  colUpdated: { pt: 'Atualizado', en: 'Updated', es: 'Actualizado' },
  ifFails: { pt: 'Se não funcionar', en: 'If it does not work', es: 'Si no funciona' },
  testsH: { pt: 'Testes de importação', en: 'Import tests', es: 'Pruebas de importación' },
  noTests: { pt: 'Nenhum teste real registrado ainda.', en: 'No real test recorded yet.', es: 'Todavía no hay pruebas reales registradas.' },
  colDate: { pt: 'Data', en: 'Date', es: 'Fecha' },
  colVersion: { pt: 'PaceTake', en: 'PaceTake', es: 'PaceTake' },
  colSetup: { pt: 'Câmera e aparelho', en: 'Camera and device', es: 'Cámara y dispositivo' },
  colImport: { pt: 'Importação', en: 'Import', es: 'Importación' },
  colIndicators: { pt: 'Dados no início, meio e fim', en: 'Data at start, middle, end', es: 'Datos al inicio, medio y final' },
  colOutcome: { pt: 'Resultado', en: 'Result', es: 'Resultado' },
  import: {
    aceito: { pt: 'aceita', en: 'accepted', es: 'aceptada' },
    recusado: { pt: 'recusada', en: 'rejected', es: 'rechazada' },
    pendente: { pt: 'pendente', en: 'pending', es: 'pendiente' },
  },
  yes: { pt: 'sim', en: 'yes', es: 'sí' },
  no: { pt: 'não', en: 'no', es: 'no' },
  filesH: { pt: 'Câmeras e arquivos', en: 'Cameras and files', es: 'Cámaras y archivos' },
  filesLead: {
    pt: 'Como o PaceTake lê cada tipo de arquivo. Isto diz respeito à leitura; a importação depende do editor, acima.',
    en: 'How PaceTake reads each kind of file. This is about reading; importing depends on the editor, above.',
    es: 'Cómo PaceTake lee cada tipo de archivo. Esto se refiere a la lectura; la importación depende del editor, arriba.',
  },
  files: [
    {
      k: { pt: 'DJI (MP4)', en: 'DJI (MP4)', es: 'DJI (MP4)' },
      v: {
        pt: 'Início lido do nome original (`DJI_AAAAMMDDHHMMSS_…`) e dos metadados. A prévia LRF fica junto da gravação.',
        en: 'Start read from the original name (`DJI_YYYYMMDDHHMMSS_…`) and the metadata. The LRF preview stays with its recording.',
        es: 'Inicio leído del nombre original (`DJI_AAAAMMDDHHMMSS_…`) y de los metadatos. La vista previa LRF queda con su grabación.',
      },
    },
    {
      k: { pt: 'Insta360 (INSV e MP4)', en: 'Insta360 (INSV and MP4)', es: 'Insta360 (INSV y MP4)' },
      v: {
        pt: 'Início lido do nome original (`VID_AAAAMMDD_HHMMSS_…`). Em 360°, os arquivos das duas lentes (`_00_` e `_10_`) e a prévia LRV viram uma gravação só, com um FIT.',
        en: 'Start read from the original name (`VID_YYYYMMDD_HHMMSS_…`). In 360°, the two lens files (`_00_` and `_10_`) and the LRV preview become a single recording with one FIT file.',
        es: 'Inicio leído del nombre original (`VID_AAAAMMDD_HHMMSS_…`). En 360°, los archivos de las dos lentes (`_00_` y `_10_`) y la vista previa LRV se convierten en una sola grabación, con un FIT.',
      },
    },
    {
      k: { pt: 'Celular e outras câmeras (MP4, MOV)', en: 'Phones and other cameras (MP4, MOV)', es: 'Móviles y otras cámaras (MP4, MOV)' },
      v: {
        pt: 'Início pelos metadados, quando existem. Sem eles, você informa o horário: veja [como achar o horário original](guide:original-time).',
        en: 'Start from the metadata, when present. Without it, you enter the time: see [how to find the original time](guide:original-time).',
        es: 'Inicio por los metadatos, cuando existen. Sin ellos, indicas la hora: mira [cómo encontrar la hora original](guide:original-time).',
      },
    },
    {
      k: { pt: 'Atividade (FIT)', en: 'Activity (FIT)', es: 'Actividad (FIT)' },
      v: {
        pt: 'Arquivo FIT de atividade exportado do relógio ou do app de treino, até 10 MiB. Até 10 clipes por projeto.',
        en: 'Activity FIT file exported from your watch or training app, up to 10 MiB. Up to 10 clips per project.',
        es: 'Archivo FIT de actividad exportado del reloj o de la app de entrenamiento, hasta 10 MiB. Hasta 10 clips por proyecto.',
      },
    },
  ],
  unsupportedH: { pt: 'Não suportado, e o que fazer', en: 'Not supported, and what to do', es: 'No compatible, y qué hacer' },
  unsupported: [
    {
      k: { pt: 'Câmera lenta, timelapse, TimeShift e Bullet Time', en: 'Slow motion, timelapse, TimeShift and Bullet Time', es: 'Cámara lenta, timelapse, TimeShift y Bullet Time' },
      v: { pt: 'O tempo do vídeo não é o tempo real. Use gravações em velocidade normal.', en: 'Video time is not real time. Use recordings at normal speed.', es: 'El tiempo del vídeo no es el tiempo real. Usa grabaciones a velocidad normal.' },
    },
    {
      k: { pt: 'Vídeo editado ou exportado por outro app', en: 'Video edited or exported by another app', es: 'Vídeo editado o exportado por otra app' },
      v: { pt: 'O início e a duração mudam. Use a filmagem original da câmera.', en: 'The start and duration change. Use the original camera footage.', es: 'El inicio y la duración cambian. Usa la grabación original de la cámara.' },
    },
    {
      k: { pt: 'Exportar em 360° esférico com Stats (Insta360)', en: 'Spherical 360° export with Stats (Insta360)', es: 'Exportar en 360° esférico con Stats (Insta360)' },
      v: { pt: 'A Insta360 não suporta. Reenquadre e exporte em vídeo plano.', en: 'Insta360 does not support it. Reframe and export a flat video.', es: 'Insta360 no lo permite. Reencuadra y exporta un vídeo plano.' },
    },
    {
      k: { pt: 'Arquivo .zip no app Insta360', en: '.zip file in the Insta360 app', es: 'Archivo .zip en la app Insta360' },
      v: { pt: 'O app não abre ZIP. Extraia e selecione o .fit (ou o .gpx) do clipe.', en: 'The app does not open ZIP files. Extract it and pick the clip .fit (or .gpx).', es: 'La app no abre ZIP. Extráelo y elige el .fit (o el .gpx) del clip.' },
    },
  ],
  knownH: { pt: 'Problemas conhecidos e alternativas', en: 'Known problems and alternatives', es: 'Problemas conocidos y alternativas' },
  known: [
    {
      k: {
        pt: 'DJI Mimo: "tempo do arquivo incompatível com o tempo de gravação"',
        en: 'DJI Mimo: "sports data file time incompatible with the recording time"',
        es: 'DJI Mimo: "tiempo del archivo incompatible con el tiempo de grabación"',
      },
      v: {
        pt: 'O vídeo aberto no Mimo provavelmente já foi exportado pelo próprio Mimo (dji_export_…). Segundo a ajuda da DJI, a exportação muda a hora do vídeo e os dados deixam de casar. Conecte a câmera, abra o clipe pelo álbum da câmera, aplique o painel e só depois exporte. Veja o [guia do DJI Mimo](guide:dji-mimo).',
        en: 'The video opened in Mimo was probably already exported by Mimo itself (dji_export_…). According to DJI\'s help, exporting changes the video time and the data no longer matches. Connect the camera, open the clip from the camera album, add the dashboard and only then export. See the [DJI Mimo guide](guide:dji-mimo).',
        es: 'El vídeo abierto en Mimo probablemente ya fue exportado por el propio Mimo (dji_export_…). Según la ayuda de DJI, la exportación cambia la hora del vídeo y los datos dejan de coincidir. Conecta la cámara, abre el clip desde el álbum de la cámara, añade el panel y solo después exporta. Mira la [guía de DJI Mimo](guide:dji-mimo).',
      },
    },
    {
      k: { pt: 'Editor recusa o .fit', en: 'Editor rejects the .fit', es: 'El editor rechaza el .fit' },
      v: { pt: 'No Insta360 App e no Insta360 Studio, use o .gpx do mesmo clipe, gerado junto.', en: 'In the Insta360 app and Insta360 Studio, use the .gpx of the same clip, generated alongside.', es: 'En la app Insta360 e Insta360 Studio, usa el .gpx del mismo clip, generado junto.' },
    },
    {
      k: { pt: 'Horário do vídeo não lido', en: 'Video time not read', es: 'Hora del vídeo no leída' },
      v: {
        pt: 'Informe à mão na etapa Conferir sincronização: veja [como achar o horário original](guide:original-time).',
        en: 'Enter it by hand in the Check sync step: see [how to find the original time](guide:original-time).',
        es: 'Indícala a mano en el paso Revisar sincronización: mira [cómo encontrar la hora original](guide:original-time).',
      },
    },
  ],
  reportH: { pt: 'Testou num editor?', en: 'Tested it in an editor?', es: '¿Lo probaste en un editor?' },
  reportP: {
    pt: 'Depois de baixar, responda "Funcionou?" no próprio PaceTake. A resposta fica presa àquela versão do arquivo e ajuda a separar arquivo válido de importação que funciona.',
    en: 'After downloading, answer "Did it work?" in PaceTake itself. The answer is tied to that version of the file and helps tell a valid file apart from an import that works.',
    es: 'Después de descargar, responde "¿Funcionó?" en el propio PaceTake. La respuesta queda ligada a esa versión del archivo y ayuda a distinguir un archivo válido de una importación que funciona.',
  },
} as const;

export const PRIVACY_PAGE = {
  title: { pt: 'Privacidade no PaceTake', en: 'Privacy at PaceTake', es: 'Privacidad en PaceTake' },
  description: {
    pt: 'Como o PaceTake trata seus dados: arquivos processados só no navegador, sem cadastro, e cookies de estatística e de anúncios só com a sua permissão.',
    en: 'How PaceTake handles your data: files processed only in your browser, no sign-up, and statistics and ad cookies only with your permission.',
    es: 'Cómo PaceTake trata tus datos: archivos procesados solo en el navegador, sin registro, y cookies de estadística y de anuncios solo con tu permiso.',
  },
  h1: { pt: 'Privacidade', en: 'Privacy', es: 'Privacidad' },
  lead: {
    pt: 'O PaceTake foi feito para funcionar sem conhecer você: os arquivos ficam no seu aparelho e não há cadastro.',
    en: 'PaceTake was built to work without knowing you: files stay on your device and there is no sign-up.',
    es: 'PaceTake se hizo para funcionar sin conocerte: los archivos se quedan en tu dispositivo y no hay registro.',
  },
  filesH: { pt: 'Seus arquivos', en: 'Your files', es: 'Tus archivos' },
  files: [
    {
      pt: 'O FIT da atividade e os vídeos são lidos **no seu navegador**. Eles não são enviados para nenhum servidor, nem os arquivos gerados.',
      en: 'The activity FIT file and the videos are read **in your browser**. They are not sent to any server, and neither are the generated files.',
      es: 'El FIT de la actividad y los vídeos se leen **en tu navegador**. No se envían a ningún servidor, ni tampoco los archivos generados.',
    },
    {
      pt: 'O projeto fica só na memória da página: recarregar ou fechar a aba apaga tudo.',
      en: 'The project lives only in the page memory: reloading or closing the tab deletes everything.',
      es: 'El proyecto vive solo en la memoria de la página: recargar o cerrar la pestaña lo borra todo.',
    },
    {
      pt: 'Neste navegador ficam guardados só o idioma, o tema e as suas escolhas sobre estatísticas e anúncios.',
      en: 'This browser only keeps your language, theme and your choices about statistics and ads.',
      es: 'En este navegador solo se guardan el idioma, el tema y tus elecciones sobre estadísticas y anuncios.',
    },
  ],
  statsH: { pt: 'Estatísticas anônimas', en: 'Anonymous statistics', es: 'Estadísticas anónimas' },
  statsOff: {
    pt: 'Este site não coleta estatísticas de uso.',
    en: 'This site does not collect usage statistics.',
    es: 'Este sitio no recopila estadísticas de uso.',
  },
  statsIntro: {
    optout: {
      pt: 'O PaceTake conta de forma anônima e agregada quais etapas e editores são usados e quais problemas aparecem, para saber o que corrigir primeiro. Você pode desligar a qualquer momento, abaixo ou no rodapé do app, e o app funciona igual.',
      en: 'PaceTake counts anonymously and in aggregate which steps and editors are used and which problems come up, to know what to fix first. You can turn this off at any time, below or in the app footer, and the app works the same.',
      es: 'PaceTake cuenta de forma anónima y agregada qué pasos y editores se usan y qué problemas aparecen, para saber qué corregir primero. Puedes desactivarlo en cualquier momento, abajo o en el pie de la app, y la app funciona igual.',
    },
    optin: {
      pt: 'Com a sua permissão, o PaceTake conta de forma agregada quais etapas e editores são usados e quais problemas aparecem, para saber o que corrigir primeiro. Sem permissão, nada é enviado e o app funciona igual.',
      en: 'With your permission, PaceTake counts in aggregate which steps and editors are used and which problems come up, to know what to fix first. Without permission, nothing is sent and the app works the same.',
      es: 'Con tu permiso, PaceTake cuenta de forma agregada qué pasos y editores se usan y qué problemas aparecen, para saber qué corregir primero. Sin permiso, no se envía nada y la app funciona igual.',
    },
  },
  statsBasis: {
    optout: {
      pt: '**Serviço, base legal e retenção:** as contagens vão para o Umami, um serviço de estatísticas sem cookies que não guarda o endereço IP. A base legal é o legítimo interesse em melhorar o PaceTake com dados anônimos; você pode se opor desligando abaixo. Os dados agregados ficam guardados por até {months} meses.',
      en: '**Service, legal basis and retention:** the counts go to Umami, a cookie-free statistics service that does not store IP addresses. The legal basis is the legitimate interest in improving PaceTake with anonymous data; you can object by turning it off below. Aggregated data is kept for up to {months} months.',
      es: '**Servicio, base legal y conservación:** los conteos van a Umami, un servicio de estadísticas sin cookies que no guarda la dirección IP. La base legal es el interés legítimo en mejorar PaceTake con datos anónimos; puedes oponerte desactivándolo abajo. Los datos agregados se guardan hasta {months} meses.',
    },
    optin: {
      pt: '**Serviço, base legal e retenção:** as contagens vão para o Umami, um serviço de estatísticas sem cookies que não guarda o endereço IP. A base legal é o seu consentimento, que você pode retirar a qualquer momento abaixo ou no rodapé do app. Os dados agregados ficam guardados por até {months} meses.',
      en: '**Service, legal basis and retention:** the counts go to Umami, a cookie-free statistics service that does not store IP addresses. The legal basis is your consent, which you can withdraw at any time below or in the app footer. Aggregated data is kept for up to {months} months.',
      es: '**Servicio, base legal y conservación:** los conteos van a Umami, un servicio de estadísticas sin cookies que no guarda la dirección IP. La base legal es tu consentimiento, que puedes retirar en cualquier momento abajo o en el pie de la app. Los datos agregados se guardan hasta {months} meses.',
    },
  },
  statsOn: [
    {
      pt: '**O que é contado:** visitas às páginas, início do uso, análise concluída, situação de cada clipe (por exemplo, "pronto" ou "cobertura parcial"), geração concluída, downloads por tipo e editor, versão do PaceTake e idioma. O serviço também registra a localização aproximada (país, região e cidade), o navegador, o sistema e o tamanho da tela.',
      en: '**What is counted:** page visits, starting to use the tool, analysis completed, each clip status (for example, "ready" or "partial coverage"), generation completed, downloads by type and editor, PaceTake version and language. The service also records the approximate location (country, region and city), browser, system and screen size.',
      es: '**Qué se cuenta:** visitas a las páginas, inicio del uso, análisis completado, estado de cada clip (por ejemplo, "listo" o "cobertura parcial"), generación completada, descargas por tipo y editor, versión de PaceTake e idioma. El servicio también registra la ubicación aproximada (país, región y ciudad), el navegador, el sistema y el tamaño de pantalla.',
    },
    {
      pt: '**O que nunca sai do aparelho:** arquivos FIT ou de vídeo, nomes de arquivo, rotas, coordenadas, horários, identificadores de atividade e qualquer texto que você digite.',
      en: '**What never leaves your device:** FIT or video files, file names, routes, coordinates, times, activity identifiers and any text you type.',
      es: '**Qué nunca sale del dispositivo:** archivos FIT o de vídeo, nombres de archivo, rutas, coordenadas, horas, identificadores de actividad y cualquier texto que escribas.',
    },
    {
      pt: 'Se o navegador enviar o sinal Global Privacy Control, o PaceTake não pergunta e não envia estatísticas.',
      en: 'If your browser sends the Global Privacy Control signal, PaceTake does not ask and does not send statistics.',
      es: 'Si tu navegador envía la señal Global Privacy Control, PaceTake no pregunta ni envía estadísticas.',
    },
  ],
  gaH: { pt: 'Google Analytics nas páginas do site', en: 'Google Analytics on the site pages', es: 'Google Analytics en las páginas del sitio' },
  ga: [
    {
      pt: 'As páginas públicas (início, guias e as demais páginas de texto) usam o **Google Analytics**, carregado pelo Gerenciador de Tags do Google. O script do Google é carregado em toda visita a essas páginas, com os cookies bloqueados até você permitir. Ele nunca é usado na ferramenta, onde ficam os seus arquivos.',
      en: 'The public pages (home, guides and the other text pages) use **Google Analytics**, loaded through Google Tag Manager. The Google script loads on every visit to these pages, with cookies blocked until you allow them. It is never used in the tool, where your files are.',
      es: 'Las páginas públicas (inicio, guías y las demás páginas de texto) usan **Google Analytics**, cargado con Google Tag Manager. El script de Google se carga en cada visita a estas páginas, con las cookies bloqueadas hasta que las permitas. Nunca se usa en la herramienta, donde están tus archivos.',
    },
    {
      pt: '**Enquanto você não responde:** o Google recebe, sem cookies, um aviso da visita e das interações com a página (como rolagem e cliques em links), com o endereço da página, o site de origem, o navegador, o aparelho e o endereço IP da conexão, que indica a localização aproximada.',
      en: '**Until you answer:** Google receives, without cookies, a notice of the visit and of interactions with the page (such as scrolling and link clicks), with the page address, the referring site, the browser, the device and the connection IP address, which indicates the approximate location.',
      es: '**Mientras no respondes:** Google recibe, sin cookies, un aviso de la visita y de las interacciones con la página (como el desplazamiento y los clics en enlaces), con la dirección de la página, el sitio de origen, el navegador, el dispositivo y la dirección IP de la conexión, que indica la ubicación aproximada.',
    },
    {
      pt: '**Se você permitir:** além disso, um identificador aleatório fica guardado em cookies (`_ga`), que duram até 2 anos e servem para reconhecer novas visitas. Os cookies de publicidade continuam bloqueados.',
      en: '**If you allow it:** in addition, a random identifier is kept in cookies (`_ga`), which last up to 2 years and are used to recognise new visits. Advertising cookies stay blocked.',
      es: '**Si lo permites:** además, un identificador aleatorio se guarda en cookies (`_ga`), que duran hasta 2 años y sirven para reconocer nuevas visitas. Las cookies de publicidad siguen bloqueadas.',
    },
    {
      pt: '**Se você recusar, ou se o navegador enviar o sinal Global Privacy Control:** o PaceTake desliga os envios do Google Analytics e apaga os cookies dele. O navegador ainda baixa o script do Google, que recebe o endereço IP para entregá-lo.',
      en: '**If you decline, or if your browser sends the Global Privacy Control signal:** PaceTake turns off Google Analytics reporting and deletes its cookies. The browser still downloads the script from Google, which receives the IP address to deliver it.',
      es: '**Si lo rechazas, o si tu navegador envía la señal Global Privacy Control:** PaceTake desactiva los envíos de Google Analytics y borra sus cookies. El navegador aún descarga el script de Google, que recibe la dirección IP para entregarlo.',
    },
    {
      pt: '**Base legal e retenção:** para os cookies, o seu consentimento, que você pode retirar abaixo a qualquer momento; para a contagem sem cookies, o legítimo interesse em melhorar o site, a que você pode se opor desligando abaixo. O Google guarda os dados de visita por até 14 meses e pode processá-los fora do seu país. Veja [como o Google usa as informações de sites que usam os serviços dele](https://policies.google.com/technologies/partner-sites).',
      en: '**Legal basis and retention:** for cookies, your consent, which you can withdraw below at any time; for cookie-free counting, the legitimate interest in improving the site, which you can object to by turning it off below. Google keeps visit data for up to 14 months and may process it outside your country. See [how Google uses information from sites that use its services](https://policies.google.com/technologies/partner-sites).',
      es: '**Base legal y conservación:** para las cookies, tu consentimiento, que puedes retirar abajo en cualquier momento; para el conteo sin cookies, el interés legítimo en mejorar el sitio, al que puedes oponerte desactivándolo abajo. Google guarda los datos de visita hasta 14 meses y puede procesarlos fuera de tu país. Mira [cómo usa Google la información de los sitios que usan sus servicios](https://policies.google.com/technologies/partner-sites).',
    },
  ],
  gaState: { pt: 'Google Analytics neste navegador:', en: 'Google Analytics in this browser:', es: 'Google Analytics en este navegador:' },
  statsState: { pt: 'Sua escolha neste navegador:', en: 'Your choice in this browser:', es: 'Tu elección en este navegador:' },
  stateOn: { pt: 'ligadas', en: 'on', es: 'activadas' },
  stateOff: { pt: 'desligadas', en: 'off', es: 'desactivadas' },
  stateAsk: { pt: 'ainda não respondida', en: 'not answered yet', es: 'aún sin responder' },
  stateGpc: { pt: 'bloqueadas pelo Global Privacy Control', en: 'blocked by Global Privacy Control', es: 'bloqueadas por Global Privacy Control' },
  allow: { pt: 'Ligar', en: 'Turn on', es: 'Activar' },
  revoke: { pt: 'Desligar', en: 'Turn off', es: 'Desactivar' },
  feedbackH: { pt: 'Retorno do editor', en: 'Editor feedback', es: 'Comentario del editor' },
  feedbackOff: {
    pt: 'A resposta "Funcionou no editor?" fica só no seu aparelho. Você pode copiar um resumo para enviar por conta própria.',
    en: 'Your answer to "Did it work in the editor?" stays on your device. You can copy a summary to send it yourself.',
    es: 'La respuesta a "¿Funcionó en el editor?" se queda en tu dispositivo. Puedes copiar un resumen para enviarlo por tu cuenta.',
  },
  feedbackOn: {
    pt: 'A resposta "Funcionou no editor?" fica no seu aparelho. Ela só é enviada se você tocar em "Enviar retorno anônimo", e leva apenas o editor, o resultado, o motivo, o número da versão do editor, o tipo de sistema e se as estatísticas estavam permitidas. Nada de arquivos, nomes, rotas ou horários.',
    en: 'Your answer to "Did it work in the editor?" stays on your device. It is only sent if you tap "Send anonymous feedback", and it carries just the editor, the result, the reason, the editor version number, the type of system and whether statistics were allowed. No files, names, routes or times.',
    es: 'La respuesta a "¿Funcionó en el editor?" se queda en tu dispositivo. Solo se envía si tocas "Enviar comentario anónimo", y lleva únicamente el editor, el resultado, el motivo, el número de versión del editor, el tipo de sistema y si las estadísticas estaban permitidas. Nada de archivos, nombres, rutas ni horas.',
  },
  adsH: { pt: 'Anúncios', en: 'Ads', es: 'Anuncios' },
  adsOff: {
    pt: 'Este site não mostra anúncios.',
    en: 'This site does not show ads.',
    es: 'Este sitio no muestra anuncios.',
  },
  adsIntro: {
    pt: 'O PaceTake participa do programa **Google AdSense**, que ajuda a manter o site gratuito. Os anúncios aparecem só nos guias, sempre identificados como publicidade, nunca dentro da ferramenta, e só carregam depois que você permite no próprio espaço do anúncio.',
    en: 'PaceTake takes part in the **Google AdSense** program, which helps keep the site free. Ads only appear in the guides, always labelled as advertising, never inside the tool, and they only load after you allow them in the ad space itself.',
    es: 'PaceTake participa en el programa **Google AdSense**, que ayuda a mantener el sitio gratuito. Los anuncios aparecen solo en las guías, siempre identificados como publicidad, nunca dentro de la herramienta, y solo se cargan después de que lo permitas en el propio espacio del anuncio.',
  },
  adsGoogle: [
    {
      pt: 'Fornecedores terceiros, incluindo o Google, usam cookies para veicular anúncios com base em visitas anteriores do usuário a este e a outros sites.',
      en: 'Third-party vendors, including Google, use cookies to serve ads based on a user\'s prior visits to this website or other websites.',
      es: 'Proveedores externos, incluido Google, usan cookies para mostrar anuncios basados en las visitas anteriores del usuario a este y a otros sitios web.',
    },
    {
      pt: 'Com os cookies de publicidade, o Google e os parceiros dele podem veicular anúncios com base nas suas visitas a este e a outros sites na Internet.',
      en: 'Google\'s use of advertising cookies enables it and its partners to serve ads based on your visits to this and other sites on the Internet.',
      es: 'Las cookies de publicidad permiten a Google y a sus socios mostrar anuncios basados en tus visitas a este y a otros sitios de Internet.',
    },
    {
      pt: 'Você pode desativar a publicidade personalizada nas [Configurações de anúncios do Google](https://adssettings.google.com). Para outros fornecedores, use [www.aboutads.info/choices](https://www.aboutads.info/choices) ou, na Europa, [www.youronlinechoices.eu](https://www.youronlinechoices.eu).',
      en: 'You can opt out of personalized advertising in [Google Ads Settings](https://adssettings.google.com). For other vendors, use [www.aboutads.info/choices](https://www.aboutads.info/choices) or, in Europe, [www.youronlinechoices.eu](https://www.youronlinechoices.eu).',
      es: 'Puedes desactivar la publicidad personalizada en la [Configuración de anuncios de Google](https://adssettings.google.com). Para otros proveedores, usa [www.aboutads.info/choices](https://www.aboutads.info/choices) o, en Europa, [www.youronlinechoices.eu](https://www.youronlinechoices.eu).',
    },
    {
      pt: 'Fornecedor e rede de anúncios neste site: **Google AdSense**, do Google ([política de privacidade do Google](https://policies.google.com/privacy)). Veja também [como o Google usa as informações de sites que usam os serviços dele](https://policies.google.com/technologies/partner-sites).',
      en: 'Ad vendor and network on this site: **Google AdSense**, by Google ([Google privacy policy](https://policies.google.com/privacy)). See also [how Google uses information from sites that use its services](https://policies.google.com/technologies/partner-sites).',
      es: 'Proveedor y red de anuncios en este sitio: **Google AdSense**, de Google ([política de privacidad de Google](https://policies.google.com/privacy)). Mira también [cómo usa Google la información de los sitios que usan sus servicios](https://policies.google.com/technologies/partner-sites).',
    },
    {
      pt: 'Nada do que você coloca na ferramenta (arquivos, horários, rotas) é compartilhado com o Google ou com anunciantes.',
      en: 'Nothing you put into the tool (files, times, routes) is shared with Google or advertisers.',
      es: 'Nada de lo que pones en la herramienta (archivos, horas, rutas) se comparte con Google ni con anunciantes.',
    },
  ],
  adsChoice: {
    pt: 'A sua escolha fica salva neste navegador e pode ser mudada aqui a qualquer momento.',
    en: 'Your choice is saved in this browser and can be changed here at any time.',
    es: 'Tu elección se guarda en este navegador y puedes cambiarla aquí en cualquier momento.',
  },
  adsState: { pt: 'Anúncios neste navegador:', en: 'Ads in this browser:', es: 'Anuncios en este navegador:' },
  supportH: { pt: 'Apoio', en: 'Support', es: 'Apoyo' },
  supportP: {
    pt: 'O apoio é feito numa plataforma externa, com a política de privacidade dela. O PaceTake não recebe dados de pagamento.',
    en: 'Support happens on an external platform, under its own privacy policy. PaceTake does not receive payment details.',
    es: 'El apoyo se hace en una plataforma externa, con su propia política de privacidad. PaceTake no recibe datos de pago.',
  },
  cookiesH: { pt: 'Cookies e armazenamento no navegador', en: 'Cookies and browser storage', es: 'Cookies y almacenamiento en el navegador' },
  cookiesP: [
    {
      pt: 'O PaceTake não cria cookies próprios. Ele guarda no armazenamento local do navegador só as preferências citadas acima (idioma, tema, estatísticas e anúncios), que nunca saem do seu aparelho.',
      en: 'PaceTake does not set cookies of its own. It keeps in the browser local storage only the preferences listed above (language, theme, statistics and ads), which never leave your device.',
      es: 'PaceTake no crea cookies propias. Guarda en el almacenamiento local del navegador solo las preferencias citadas arriba (idioma, tema, estadísticas y anuncios), que nunca salen de tu dispositivo.',
    },
    {
      pt: 'Cookies de terceiros só aparecem se você permitir os anúncios nos guias (veja Anúncios). Você pode apagar tudo nas configurações do navegador, em "dados de sites".',
      en: 'Third-party cookies only appear if you allow ads in the guides (see Ads). You can delete everything in your browser settings, under "site data".',
      es: 'Las cookies de terceros solo aparecen si permites los anuncios en las guías (mira Anuncios). Puedes borrarlo todo en la configuración del navegador, en "datos de sitios".',
    },
  ],
  /** no lugar de cookiesP quando o Google Analytics está configurado */
  cookiesGa: [
    {
      pt: 'Sem a sua permissão, o PaceTake não cria cookies. Ele guarda no armazenamento local do navegador só as preferências citadas acima (idioma, tema, estatísticas e anúncios), que nunca saem do seu aparelho.',
      en: 'Without your permission, PaceTake does not set cookies. It keeps in the browser local storage only the preferences listed above (language, theme, statistics and ads), which never leave your device.',
      es: 'Sin tu permiso, PaceTake no crea cookies. Guarda en el almacenamiento local del navegador solo las preferencias citadas arriba (idioma, tema, estadísticas y anuncios), que nunca salen de tu dispositivo.',
    },
    {
      pt: 'Os cookies do Google Analytics só aparecem se você permitir, e os de publicidade, só se você permitir os anúncios nos guias. Você pode apagar tudo nas configurações do navegador, em "dados de sites".',
      en: 'Google Analytics cookies only appear if you allow them, and advertising cookies only if you allow ads in the guides. You can delete everything in your browser settings, under "site data".',
      es: 'Las cookies de Google Analytics solo aparecen si las permites, y las de publicidad, solo si permites los anuncios en las guías. Puedes borrarlo todo en la configuración del navegador, en "datos de sitios".',
    },
  ],
  linksH: { pt: 'Links para outros sites', en: 'Links to other sites', es: 'Enlaces a otros sitios' },
  linksP: {
    pt: 'Os guias têm links para sites de terceiros, como a ajuda da DJI, da Insta360 e das marcas de relógio. Esses sites têm as próprias políticas de privacidade, que valem quando você os visita.',
    en: 'The guides link to third-party sites, such as DJI, Insta360 and watch brand help pages. Those sites have their own privacy policies, which apply when you visit them.',
    es: 'Las guías tienen enlaces a sitios de terceros, como la ayuda de DJI, de Insta360 y de las marcas de relojes. Esos sitios tienen sus propias políticas de privacidad, que se aplican cuando los visitas.',
  },
  rightsH: { pt: 'Seus direitos', en: 'Your rights', es: 'Tus derechos' },
  rightsP: {
    pt: 'Como o PaceTake não tem cadastro e não recebe seus arquivos, não guarda dados que identifiquem você. Pela LGPD (Brasil) e pelo GDPR (Europa), você pode pedir informações, correção ou exclusão de dados pessoais: escreva pelo canal da [página de contato](page:contact). Pedidos sobre dados de anúncios do Google são atendidos pelo próprio Google, nos links acima.',
    en: 'Since PaceTake has no sign-up and does not receive your files, it keeps no data that identifies you. Under the LGPD (Brazil) and the GDPR (Europe), you can ask for information, correction or deletion of personal data: write through the [contact page](page:contact). Requests about Google ads data are handled by Google itself, through the links above.',
    es: 'Como PaceTake no tiene registro y no recibe tus archivos, no guarda datos que te identifiquen. Según la LGPD (Brasil) y el RGPD (Europa), puedes pedir información, corrección o eliminación de datos personales: escribe por el canal de la [página de contacto](page:contact). Las solicitudes sobre datos de anuncios de Google las atiende Google, en los enlaces de arriba.',
  },
  changesH: { pt: 'Mudanças nesta política', en: 'Changes to this policy', es: 'Cambios en esta política' },
  changesP: {
    pt: 'Quando o site mudar o que coleta ou exibe, esta página é atualizada antes, com a data de revisão no fim.',
    en: 'When the site changes what it collects or shows, this page is updated first, with the revision date at the bottom.',
    es: 'Cuando el sitio cambie lo que recopila o muestra, esta página se actualiza antes, con la fecha de revisión al final.',
  },
  contactH: { pt: 'Contato', en: 'Contact', es: 'Contacto' },
  contactP: { pt: 'Dúvidas ou pedidos sobre privacidade: {contact}', en: 'Privacy questions or requests: {contact}', es: 'Dudas o solicitudes sobre privacidad: {contact}' },
  contactPage: {
    pt: 'Dúvidas ou pedidos sobre privacidade: veja a [página de contato](page:contact).',
    en: 'Privacy questions or requests: see the [contact page](page:contact).',
    es: 'Dudas o solicitudes sobre privacidad: mira la [página de contacto](page:contact).',
  },
  hostH: { pt: 'Hospedagem', en: 'Hosting', es: 'Alojamiento' },
  hostP: {
    pt: 'As páginas são servidas pelo GitHub Pages, que, como todo servidor web, recebe o endereço IP de quem acessa para entregar as páginas.',
    en: 'Pages are served by GitHub Pages, which, like any web server, receives the visitor IP address to deliver the pages.',
    es: 'Las páginas se sirven desde GitHub Pages, que, como cualquier servidor web, recibe la dirección IP de quien accede para entregar las páginas.',
  },
} as const;

export const SUPPORT_PAGE = {
  title: { pt: 'Apoie o PaceTake', en: 'Support PaceTake', es: 'Apoya PaceTake' },
  description: {
    pt: 'O PaceTake é gratuito e continua gratuito. Se ele te ajudou, você pode apoiar o desenvolvimento numa plataforma externa.',
    en: 'PaceTake is free and stays free. If it helped you, you can support its development on an external platform.',
    es: 'PaceTake es gratuito y seguirá siéndolo. Si te ayudó, puedes apoyar su desarrollo en una plataforma externa.',
  },
  h1: { pt: 'Apoie o PaceTake', en: 'Support PaceTake', es: 'Apoya PaceTake' },
  lead: {
    pt: 'Tudo no PaceTake é gratuito e vai continuar assim: sincronização, arquivos FIT e GPX e diagnóstico. Não existe versão paga nem recurso bloqueado.',
    en: 'Everything in PaceTake is free and will stay that way: syncing, FIT and GPX files and diagnostics. There is no paid version and no locked feature.',
    es: 'Todo en PaceTake es gratuito y seguirá así: sincronización, archivos FIT y GPX y diagnóstico. No hay versión de pago ni funciones bloqueadas.',
  },
  why: {
    pt: 'Se ele te poupou tempo, o apoio ajuda a manter o site no ar, testar novos editores e câmeras e corrigir o que aparecer.',
    en: 'If it saved you time, support helps keep the site running, test new editors and cameras, and fix whatever comes up.',
    es: 'Si te ahorró tiempo, el apoyo ayuda a mantener el sitio, probar nuevos editores y cámaras y corregir lo que aparezca.',
  },
  button: { pt: 'Apoiar no {platform}', en: 'Support on {platform}', es: 'Apoyar en {platform}' },
  note: {
    pt: 'Você vai para {platform}, fora do PaceTake. Nada do seu projeto é enviado, e o app continua igual com ou sem apoio.',
    en: 'You will go to {platform}, outside PaceTake. Nothing from your project is sent, and the app stays the same with or without support.',
    es: 'Irás a {platform}, fuera de PaceTake. No se envía nada de tu proyecto, y la app sigue igual con o sin apoyo.',
  },
} as const;

export const NOT_FOUND = {
  title: { pt: 'Página não encontrada', en: 'Page not found', es: 'Página no encontrada' },
  p: { pt: 'Este endereço não existe no PaceTake.', en: 'This address does not exist on PaceTake.', es: 'Esta dirección no existe en PaceTake.' },
  home: { pt: 'Ir para o início', en: 'Go to the home page', es: 'Ir al inicio' },
} as const;

/** Nome legível da plataforma de apoio, pelo endereço. */
export function platformName(url: string): string {
  let host = '';
  try { host = new URL(url).hostname.replace(/^www\./, ''); } catch { return url; }
  const known: [RegExp, string][] = [
    [/(^|\.)ko-fi\.com$/, 'Ko-fi'], [/^github\.com$/, 'GitHub Sponsors'], [/(^|\.)buymeacoffee\.com$/, 'Buy Me a Coffee'],
    [/(^|\.)apoia\.se$/, 'Apoia.se'], [/(^|\.)patreon\.com$/, 'Patreon'], [/(^|\.)opencollective\.com$/, 'Open Collective'],
    [/(^|\.)liberapay\.com$/, 'Liberapay'], [/(^|\.)catarse\.me$/, 'Catarse'], [/(^|\.)livepix\.gg$/, 'LivePix'],
  ];
  return known.find(([re]) => re.test(host))?.[1] ?? host;
}
