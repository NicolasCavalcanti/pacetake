// Guias de apoio (RF-12): exportar a atividade, formatos de arquivo, gravação, fuso horário e vários clipes.
// Os passos de outros serviços seguem a ajuda oficial de cada um (links no próprio texto) e podem mudar com
// novas versões desses apps: revise ao atualizar SITE_UPDATED.
import type { GuideDef } from './types';

export const MORE_GUIDES: GuideDef[] = [
  // --- Garmin -------------------------------------------------------------------------------------------
  {
    id: 'export-garmin',
    group: 'export',
    slug: { pt: 'exportar-fit-garmin-connect', en: 'export-fit-garmin-connect', es: 'exportar-fit-garmin-connect' },
    title: {
      pt: 'Como exportar o arquivo FIT original do Garmin Connect',
      en: 'How to export the original FIT file from Garmin Connect',
      es: 'Cómo exportar el archivo FIT original de Garmin Connect',
    },
    description: {
      pt: 'Passo a passo para baixar o arquivo FIT original de uma atividade no Garmin Connect, pelo computador ou pelo celular, e o que fazer com o .zip.',
      en: 'Step by step to download the original FIT file of an activity from Garmin Connect, on a computer or a phone, and what to do with the .zip.',
      es: 'Paso a paso para descargar el archivo FIT original de una actividad en Garmin Connect, desde el ordenador o el móvil, y qué hacer con el .zip.',
    },
    h1: {
      pt: 'Como exportar o arquivo FIT original do Garmin Connect',
      en: 'How to export the original FIT file from Garmin Connect',
      es: 'Cómo exportar el archivo FIT original de Garmin Connect',
    },
    lead: {
      pt: 'O relógio Garmin grava cada atividade num arquivo FIT, com todos os registros por segundo: posição, velocidade, frequência cardíaca, cadência, altitude e potência. Para colocar esses dados no vídeo, você precisa desse arquivo original, e não de um resumo. Este guia mostra onde baixá-lo.',
      en: 'A Garmin watch records each activity in a FIT file, with every per-second record: position, speed, heart rate, cadence, altitude and power. To put that data on your video you need this original file, not a summary. This guide shows where to download it.',
      es: 'El reloj Garmin graba cada actividad en un archivo FIT, con todos los registros por segundo: posición, velocidad, frecuencia cardiaca, cadencia, altitud y potencia. Para poner esos datos en el vídeo necesitas ese archivo original, no un resumen. Esta guía muestra dónde descargarlo.',
    },
    card: {
      pt: 'Baixe o FIT da atividade pelo Garmin Connect, em poucos cliques.',
      en: 'Download the activity FIT from Garmin Connect in a few clicks.',
      es: 'Descarga el FIT de la actividad desde Garmin Connect en pocos clics.',
    },
    body: [
      { h2: { pt: 'Por que o arquivo original', en: 'Why the original file', es: 'Por qué el archivo original' } },
      {
        p: {
          pt: 'O Garmin Connect oferece mais de uma forma de exportar. A opção **Exportar original** entrega exatamente o arquivo que o relógio gravou, com o horário de cada registro em UTC. As outras opções (GPX e TCX) são conversões: perdem campos, às vezes juntam pontos e podem arredondar o horário. Como o PaceTake casa a atividade com o vídeo até o segundo, o original é o mais confiável.',
          en: 'Garmin Connect offers more than one way to export. The **Export Original** option gives you exactly the file the watch recorded, with the time of every record in UTC. The other options (GPX and TCX) are conversions: they drop fields, sometimes merge points and can round the time. Since PaceTake matches the activity to the video to the second, the original is the most reliable.',
          es: 'Garmin Connect ofrece más de una forma de exportar. La opción **Exportar original** entrega exactamente el archivo que grabó el reloj, con la hora de cada registro en UTC. Las demás opciones (GPX y TCX) son conversiones: pierden campos, a veces juntan puntos y pueden redondear la hora. Como PaceTake empareja la actividad con el vídeo al segundo, el original es lo más fiable.',
        },
      },
      { h2: { pt: 'No computador (Garmin Connect na web)', en: 'On a computer (Garmin Connect on the web)', es: 'En el ordenador (Garmin Connect en la web)' } },
      {
        ol: [
          {
            pt: 'Entre em [connect.garmin.com](https://connect.garmin.com) com a sua conta Garmin.',
            en: 'Sign in at [connect.garmin.com](https://connect.garmin.com) with your Garmin account.',
            es: 'Entra en [connect.garmin.com](https://connect.garmin.com) con tu cuenta Garmin.',
          },
          {
            pt: 'No menu lateral, abra **Atividades** e depois a lista de atividades.',
            en: 'In the side menu, open **Activities** and then the list of activities.',
            es: 'En el menú lateral, abre **Actividades** y después la lista de actividades.',
          },
          {
            pt: 'Clique no nome da atividade (não na caixa de seleção) para abrir os detalhes.',
            en: 'Click the activity name (not its checkbox) to open the details.',
            es: 'Haz clic en el nombre de la actividad (no en la casilla) para abrir los detalles.',
          },
          {
            pt: 'No canto superior direito, clique no ícone de engrenagem e escolha **Exportar original**.',
            en: 'In the top-right corner, click the gear icon and choose **Export Original**.',
            es: 'En la esquina superior derecha, haz clic en el icono del engranaje y elige **Exportar original**.',
          },
          {
            pt: 'O navegador baixa um arquivo `.zip`. Extraia: dentro dele está o `.fit` da atividade, com um nome numérico, como `12345678901_ACTIVITY.fit`.',
            en: 'The browser downloads a `.zip` file. Extract it: inside is the activity `.fit`, with a numeric name such as `12345678901_ACTIVITY.fit`.',
            es: 'El navegador descarga un archivo `.zip`. Extráelo: dentro está el `.fit` de la actividad, con un nombre numérico, como `12345678901_ACTIVITY.fit`.',
          },
        ],
      },
      {
        callout: {
          pt: 'O PaceTake lê o arquivo `.fit`, não o `.zip`. Se você selecionar o `.zip`, ele aparece como formato não aceito, com a orientação para extrair antes.',
          en: 'PaceTake reads the `.fit` file, not the `.zip`. If you select the `.zip`, it shows up as an unsupported format, with a hint to extract it first.',
          es: 'PaceTake lee el archivo `.fit`, no el `.zip`. Si seleccionas el `.zip`, aparece como formato no aceptado, con la indicación de extraerlo antes.',
        },
      },
      { h2: { pt: 'Só com o celular', en: 'With only a phone', es: 'Solo con el móvil' } },
      {
        p: {
          pt: 'O aplicativo Garmin Connect para celular mostra a atividade, mas não tem a opção de exportar o arquivo original. Para fazer tudo pelo celular, abra connect.garmin.com no navegador, peça a **versão para computador** no menu do navegador e siga os mesmos passos. No Android, o `.zip` fica em Downloads e o gerenciador de arquivos extrai com um toque. No iPhone, o app Arquivos extrai o `.zip` ao tocar nele.',
          en: 'The Garmin Connect phone app shows the activity, but it has no option to export the original file. To do everything on your phone, open connect.garmin.com in the browser, request the **desktop site** from the browser menu and follow the same steps. On Android, the `.zip` lands in Downloads and the file manager extracts it with one tap. On iPhone, the Files app extracts the `.zip` when you tap it.',
          es: 'La app Garmin Connect para móvil muestra la actividad, pero no tiene la opción de exportar el archivo original. Para hacerlo todo desde el móvil, abre connect.garmin.com en el navegador, pide la **versión para ordenador** en el menú del navegador y sigue los mismos pasos. En Android, el `.zip` queda en Descargas y el gestor de archivos lo extrae con un toque. En iPhone, la app Archivos extrae el `.zip` al tocarlo.',
        },
      },
      { h2: { pt: 'Direto do relógio, pelo cabo', en: 'Straight from the watch, over the cable', es: 'Directamente del reloj, por cable' } },
      {
        p: {
          pt: 'A maioria dos relógios Garmin aparece como um dispositivo de armazenamento quando ligada ao computador pelo cabo. As atividades ficam na pasta `GARMIN/Activity`, com o nome formado pela data e hora de início. É o mesmo arquivo que o Garmin Connect recebe. No Mac, alguns modelos mais novos usam o protocolo MTP e precisam de um programa como o Android File Transfer ou o Garmin Express para mostrar os arquivos.',
          en: 'Most Garmin watches show up as a storage device when connected to a computer with the cable. Activities are in the `GARMIN/Activity` folder, named by start date and time. It is the same file Garmin Connect receives. On a Mac, some newer models use the MTP protocol and need a program such as Android File Transfer or Garmin Express to show the files.',
          es: 'La mayoría de los relojes Garmin aparecen como un dispositivo de almacenamiento al conectarlos al ordenador por cable. Las actividades están en la carpeta `GARMIN/Activity`, con el nombre formado por la fecha y hora de inicio. Es el mismo archivo que recibe Garmin Connect. En Mac, algunos modelos más nuevos usan el protocolo MTP y necesitan un programa como Android File Transfer o Garmin Express para mostrar los archivos.',
        },
      },
      { h2: { pt: 'Qual atividade escolher', en: 'Which activity to pick', es: 'Qué actividad elegir' } },
      {
        ul: [
          {
            pt: 'A atividade precisa **cobrir o horário das gravações**. Se você filmou antes de iniciar o relógio ou depois de parar, esses trechos ficam sem dados.',
            en: 'The activity has to **cover the time of the recordings**. If you filmed before starting the watch or after stopping it, those parts have no data.',
            es: 'La actividad tiene que **cubrir la hora de las grabaciones**. Si filmaste antes de iniciar el reloj o después de pararlo, esos tramos quedan sin datos.',
          },
          {
            pt: 'Se a atividade foi dividida em duas (por exemplo, por ter salvo no meio do caminho), exporte a que contém o horário de cada clipe. O PaceTake usa uma atividade por projeto.',
            en: 'If the activity was split in two (for example, because you saved it halfway), export the one that contains the time of each clip. PaceTake uses one activity per project.',
            es: 'Si la actividad se dividió en dos (por ejemplo, porque la guardaste a mitad de camino), exporta la que contiene la hora de cada clip. PaceTake usa una actividad por proyecto.',
          },
          {
            pt: 'O PaceTake aceita arquivos FIT de até 10 MiB, o que cobre atividades de muitas horas.',
            en: 'PaceTake accepts FIT files up to 10 MiB, which covers activities many hours long.',
            es: 'PaceTake acepta archivos FIT de hasta 10 MiB, lo que cubre actividades de muchas horas.',
          },
        ],
      },
      { h2: { pt: 'Próximo passo', en: 'Next step', es: 'Siguiente paso' } },
      {
        p: {
          pt: 'Com o `.fit` em mãos, [abra o PaceTake](app), adicione o arquivo e os vídeos originais da câmera e escolha o editor. Se ainda não sabe qual editor usar, veja os guias do [DJI Mimo](guide:dji-mimo), do [app Insta360](guide:insta360-app) e do [Insta360 Studio](guide:insta360-studio).',
          en: 'With the `.fit` at hand, [open PaceTake](app), add the file and the original camera videos and choose the editor. If you are not sure which editor to use, see the guides for [DJI Mimo](guide:dji-mimo), the [Insta360 app](guide:insta360-app) and [Insta360 Studio](guide:insta360-studio).',
          es: 'Con el `.fit` a mano, [abre PaceTake](app), añade el archivo y los vídeos originales de la cámara y elige el editor. Si aún no sabes qué editor usar, mira las guías de [DJI Mimo](guide:dji-mimo), la [app Insta360](guide:insta360-app) e [Insta360 Studio](guide:insta360-studio).',
        },
      },
    ],
    related: ['export-other', 'file-formats', 'recording-tips'],
  },

  // --- Strava, COROS, Polar, Suunto e Apple Watch --------------------------------------------------------
  {
    id: 'export-other',
    group: 'export',
    slug: { pt: 'exportar-fit-strava-coros-polar-suunto', en: 'export-fit-strava-coros-polar-suunto', es: 'exportar-fit-strava-coros-polar-suunto' },
    title: {
      pt: 'Exportar FIT do Strava, COROS, Polar, Suunto e Apple Watch',
      en: 'Export FIT from Strava, COROS, Polar, Suunto and Apple Watch',
      es: 'Exportar FIT de Strava, COROS, Polar, Suunto y Apple Watch',
    },
    description: {
      pt: 'Onde fica a opção de exportar a atividade em FIT no Strava, no app da COROS, no Polar Flow, no app da Suunto e no Apple Watch, com os cuidados de cada um.',
      en: 'Where to find the option to export an activity as FIT in Strava, the COROS app, Polar Flow, the Suunto app and on Apple Watch, with the caveats of each.',
      es: 'Dónde está la opción para exportar la actividad en FIT en Strava, la app de COROS, Polar Flow, la app de Suunto y el Apple Watch, con las precauciones de cada uno.',
    },
    h1: {
      pt: 'Como exportar o arquivo FIT do Strava, COROS, Polar, Suunto e Apple Watch',
      en: 'How to export a FIT file from Strava, COROS, Polar, Suunto and Apple Watch',
      es: 'Cómo exportar el archivo FIT de Strava, COROS, Polar, Suunto y Apple Watch',
    },
    lead: {
      pt: 'Cada marca esconde a exportação num lugar diferente, e algumas só oferecem o arquivo pelo computador. Aqui estão os caminhos para os serviços mais usados, sempre buscando o FIT, que guarda o horário de cada registro e todos os sensores.',
      en: 'Each brand hides the export in a different place, and some only offer the file on a computer. Here are the paths for the most used services, always aiming for FIT, which keeps the time of every record and all the sensors.',
      es: 'Cada marca esconde la exportación en un lugar distinto, y algunas solo ofrecen el archivo desde el ordenador. Aquí están los caminos para los servicios más usados, siempre buscando el FIT, que guarda la hora de cada registro y todos los sensores.',
    },
    card: {
      pt: 'O caminho até o FIT em cada app de treino, além do Garmin.',
      en: 'The path to the FIT file in each training app besides Garmin.',
      es: 'El camino hasta el FIT en cada app de entrenamiento, además de Garmin.',
    },
    body: [
      { h2: { pt: 'Strava', en: 'Strava', es: 'Strava' } },
      {
        p: {
          pt: 'A exportação do Strava só existe no site, não no aplicativo. Abra a atividade em strava.com, clique no menu de três pontos e escolha **Exportar original**. O arquivo vem no formato em que foi enviado ao Strava, que costuma ser FIT quando veio de um relógio. Se a atividade foi enviada como GPX, o original também será GPX, e aí vale buscar o FIT na origem (o app do relógio).',
          en: 'Strava export only exists on the website, not in the app. Open the activity on strava.com, click the three-dot menu and choose **Export Original**. The file comes in the format it was uploaded to Strava in, which is usually FIT when it came from a watch. If the activity was uploaded as GPX, the original will be GPX too, and then it is better to get the FIT at the source (the watch app).',
          es: 'La exportación de Strava solo existe en la web, no en la app. Abre la actividad en strava.com, haz clic en el menú de tres puntos y elige **Exportar original**. El archivo llega en el formato en que se subió a Strava, que suele ser FIT cuando vino de un reloj. Si la actividad se subió como GPX, el original también será GPX, y entonces conviene buscar el FIT en el origen (la app del reloj).',
        },
      },
      {
        ul: [
          {
            pt: 'Você só exporta o original das suas próprias atividades.',
            en: 'You can only export the original of your own activities.',
            es: 'Solo puedes exportar el original de tus propias actividades.',
          },
          {
            pt: 'O **Exportar GPX** do Strava só tem dados de GPS. Em atividades sem GPS (esteira, rolo), o arquivo sai vazio.',
            en: 'Strava **Export GPX** only has GPS data. For activities without GPS (treadmill, indoor trainer), the file comes out empty.',
            es: 'El **Exportar GPX** de Strava solo tiene datos de GPS. En actividades sin GPS (cinta, rodillo), el archivo sale vacío.',
          },
        ],
      },
      { h2: { pt: 'COROS', en: 'COROS', es: 'COROS' } },
      {
        p: {
          pt: 'No app da COROS, abra **Atividades**, toque na atividade, depois nos três pontos do canto superior direito e em **Exportar dados**. Escolha o formato **.FIT** e mande o arquivo para onde vai usar: salve em Arquivos, envie por e-mail ou por AirDrop para o computador.',
          en: 'In the COROS app, open **Activities**, tap the activity, then the three dots in the top-right corner and **Export Data**. Choose the **.FIT** format and send the file wherever you will use it: save it to Files, email it or AirDrop it to your computer.',
          es: 'En la app de COROS, abre **Actividades**, toca la actividad, luego los tres puntos de la esquina superior derecha y **Exportar datos**. Elige el formato **.FIT** y envía el archivo a donde lo vayas a usar: guárdalo en Archivos, mándalo por correo o por AirDrop al ordenador.',
        },
      },
      { h2: { pt: 'Polar', en: 'Polar', es: 'Polar' } },
      {
        p: {
          pt: 'A exportação da Polar fica no Polar Flow pela web (flow.polar.com). Entre em **Diário**, abra a sessão de treino e, no canto superior direito, use o menu **Exportar**. Há opções em TCX, CSV, FIT e GPX, e um pacote ZIP. Escolha **FIT**. Se baixar o ZIP, extraia antes de usar.',
          en: 'The Polar export is in Polar Flow on the web (flow.polar.com). Go to **Diary**, open the training session and, in the top-right corner, use the **Export** menu. There are TCX, CSV, FIT and GPX options, plus a ZIP package. Choose **FIT**. If you download the ZIP, extract it before using it.',
          es: 'La exportación de Polar está en Polar Flow en la web (flow.polar.com). Entra en **Diario**, abre la sesión de entrenamiento y, en la esquina superior derecha, usa el menú **Exportar**. Hay opciones en TCX, CSV, FIT y GPX, y un paquete ZIP. Elige **FIT**. Si descargas el ZIP, extráelo antes de usarlo.',
        },
      },
      { h2: { pt: 'Suunto', en: 'Suunto', es: 'Suunto' } },
      {
        p: {
          pt: 'No app da Suunto, abra o treino, toque nos três pontos do canto superior direito e escolha o formato. Há GPX do treino, GPX da rota e **FIT do treino**. O FIT é o mais completo (posição, horário, frequência cardíaca, potência e cadência) e é o único disponível para treinos sem GPS. Salve no aparelho ou abra direto em outro app.',
          en: 'In the Suunto app, open the workout, tap the three dots in the top-right corner and choose the format. There is workout GPX, route GPX and **workout FIT**. FIT is the most complete (position, time, heart rate, power and cadence) and the only one available for workouts without GPS. Save it on the device or open it directly in another app.',
          es: 'En la app de Suunto, abre el entrenamiento, toca los tres puntos de la esquina superior derecha y elige el formato. Hay GPX del entrenamiento, GPX de la ruta y **FIT del entrenamiento**. El FIT es el más completo (posición, hora, frecuencia cardiaca, potencia y cadencia) y el único disponible para entrenamientos sin GPS. Guárdalo en el dispositivo o ábrelo directamente en otra app.',
        },
      },
      { h2: { pt: 'Apple Watch', en: 'Apple Watch', es: 'Apple Watch' } },
      {
        p: {
          pt: 'O app Treino do Apple Watch guarda os dados no app Saúde do iPhone, que não exporta um treino em FIT. O caminho comum é um app de terceiros que lê o Saúde e gera o arquivo, como o HealthFit ou o RunGap. Neles, escolha o treino e exporte em FIT. Se você grava com um app de corrida ou ciclismo no relógio (Strava, WorkOutDoors e outros), veja se ele mesmo exporta o FIT.',
          en: 'The Apple Watch Workout app stores data in the iPhone Health app, which does not export a workout as FIT. The usual route is a third-party app that reads Health and builds the file, such as HealthFit or RunGap. In them, pick the workout and export as FIT. If you record with a running or cycling app on the watch (Strava, WorkOutDoors and others), check whether it exports FIT itself.',
          es: 'La app Entreno del Apple Watch guarda los datos en la app Salud del iPhone, que no exporta un entrenamiento en FIT. El camino habitual es una app de terceros que lee Salud y genera el archivo, como HealthFit o RunGap. En ellas, elige el entrenamiento y expórtalo en FIT. Si grabas con una app de carrera o ciclismo en el reloj (Strava, WorkOutDoors y otras), mira si ella misma exporta el FIT.',
        },
      },
      { h2: { pt: 'Antes de usar o arquivo', en: 'Before using the file', es: 'Antes de usar el archivo' } },
      {
        ul: [
          {
            pt: 'Confira a extensão: o PaceTake trabalha com `.fit`. Se veio um `.zip`, extraia. Se só existe GPX ou TCX, veja [a diferença entre FIT, GPX e TCX](guide:file-formats).',
            en: 'Check the extension: PaceTake works with `.fit`. If you got a `.zip`, extract it. If only GPX or TCX exist, see [the difference between FIT, GPX and TCX](guide:file-formats).',
            es: 'Revisa la extensión: PaceTake trabaja con `.fit`. Si llegó un `.zip`, extráelo. Si solo existe GPX o TCX, mira [la diferencia entre FIT, GPX y TCX](guide:file-formats).',
          },
          {
            pt: 'Prefira sempre o arquivo da origem (o app do relógio) ao de um serviço intermediário: cada passagem pode converter ou cortar dados.',
            en: 'Always prefer the file from the source (the watch app) over one from an intermediate service: each hop can convert or cut data.',
            es: 'Prefiere siempre el archivo del origen (la app del reloj) al de un servicio intermedio: cada paso puede convertir o recortar datos.',
          },
          {
            pt: 'Usa Garmin? Veja o [guia do Garmin Connect](guide:export-garmin).',
            en: 'Using Garmin? See the [Garmin Connect guide](guide:export-garmin).',
            es: '¿Usas Garmin? Mira la [guía de Garmin Connect](guide:export-garmin).',
          },
        ],
      },
      {
        callout: {
          pt: 'Os menus destes apps mudam de tempos em tempos. Se um nome não bater, procure por "Exportar" ou "Compartilhar" na tela da atividade, ou na ajuda oficial da marca.',
          en: 'The menus of these apps change from time to time. If a name does not match, look for "Export" or "Share" on the activity screen, or in the brand official help.',
          es: 'Los menús de estas apps cambian de vez en cuando. Si un nombre no coincide, busca "Exportar" o "Compartir" en la pantalla de la actividad, o en la ayuda oficial de la marca.',
        },
      },
    ],
    related: ['export-garmin', 'file-formats', 'multiple-clips'],
  },

  // --- Formatos ------------------------------------------------------------------------------------------
  {
    id: 'file-formats',
    group: 'export',
    slug: { pt: 'fit-gpx-tcx-diferencas', en: 'fit-gpx-tcx-differences', es: 'fit-gpx-tcx-diferencias' },
    title: {
      pt: 'FIT, GPX ou TCX: qual arquivo usar para dados no vídeo',
      en: 'FIT, GPX or TCX: which file to use for video data overlays',
      es: 'FIT, GPX o TCX: qué archivo usar para datos en el vídeo',
    },
    description: {
      pt: 'O que cada formato de atividade guarda, por que o FIT é o melhor ponto de partida para dados no vídeo e quando o GPX serve como alternativa.',
      en: 'What each activity format stores, why FIT is the best starting point for data on video, and when GPX works as an alternative.',
      es: 'Qué guarda cada formato de actividad, por qué el FIT es el mejor punto de partida para datos en el vídeo y cuándo el GPX sirve como alternativa.',
    },
    h1: {
      pt: 'FIT, GPX ou TCX: qual arquivo usar para colocar dados no vídeo',
      en: 'FIT, GPX or TCX: which file to use to put data on your video',
      es: 'FIT, GPX o TCX: qué archivo usar para poner datos en el vídeo',
    },
    lead: {
      pt: 'Relógios e apps de treino falam três formatos principais. Todos guardam o percurso, mas não guardam as mesmas coisas, e a diferença aparece justamente quando você quer mostrar frequência cardíaca, cadência ou potência sobre o vídeo.',
      en: 'Watches and training apps speak three main formats. All of them store the route, but not the same things, and the difference shows exactly when you want heart rate, cadence or power on the video.',
      es: 'Relojes y apps de entrenamiento hablan tres formatos principales. Todos guardan el recorrido, pero no las mismas cosas, y la diferencia aparece justo cuando quieres mostrar frecuencia cardiaca, cadencia o potencia sobre el vídeo.',
    },
    card: {
      pt: 'O que cada formato guarda e por que começar pelo FIT.',
      en: 'What each format stores and why to start from FIT.',
      es: 'Qué guarda cada formato y por qué empezar por el FIT.',
    },
    body: [
      { h2: { pt: 'Resumo', en: 'Summary', es: 'Resumen' } },
      {
        table: {
          head: [
            { pt: 'Formato', en: 'Format', es: 'Formato' },
            { pt: 'O que é', en: 'What it is', es: 'Qué es' },
            { pt: 'Sensores', en: 'Sensors', es: 'Sensores' },
            { pt: 'Uso no PaceTake', en: 'Use in PaceTake', es: 'Uso en PaceTake' },
          ],
          rows: [
            [
              { pt: 'FIT', en: 'FIT', es: 'FIT' },
              { pt: 'Binário, criado pela Garmin e usado pela maioria dos relógios', en: 'Binary, created by Garmin and used by most watches', es: 'Binario, creado por Garmin y usado por la mayoría de los relojes' },
              { pt: 'Todos: FC, cadência, potência, temperatura, altitude, velocidade', en: 'All of them: HR, cadence, power, temperature, altitude, speed', es: 'Todos: FC, cadencia, potencia, temperatura, altitud, velocidad' },
              { pt: 'Entrada e saída', en: 'Input and output', es: 'Entrada y salida' },
            ],
            [
              { pt: 'GPX', en: 'GPX', es: 'GPX' },
              { pt: 'Texto (XML) para trajetos de GPS', en: 'Text (XML) for GPS tracks', es: 'Texto (XML) para trayectos GPS' },
              { pt: 'Posição, altitude e horário; o resto depende de extensões', en: 'Position, altitude and time; the rest depends on extensions', es: 'Posición, altitud y hora; el resto depende de extensiones' },
              { pt: 'Saída alternativa para Insta360', en: 'Alternative output for Insta360', es: 'Salida alternativa para Insta360' },
            ],
            [
              { pt: 'TCX', en: 'TCX', es: 'TCX' },
              { pt: 'Texto (XML) criado pela Garmin para treinos', en: 'Text (XML) created by Garmin for workouts', es: 'Texto (XML) creado por Garmin para entrenamientos' },
              { pt: 'FC, cadência e voltas; potência por extensão', en: 'HR, cadence and laps; power through an extension', es: 'FC, cadencia y vueltas; potencia por extensión' },
              { pt: 'Não usado', en: 'Not used', es: 'No se usa' },
            ],
          ],
        },
      },
      { h2: { pt: 'FIT: o arquivo do próprio relógio', en: 'FIT: the watch own file', es: 'FIT: el archivo del propio reloj' } },
      {
        p: {
          pt: 'O FIT (Flexible and Interoperable Data Transfer) é o formato em que Garmin, COROS, Suunto, Wahoo e muitos outros gravam as atividades. É binário e compacto: uma corrida de uma hora cabe em poucas centenas de kilobytes. Cada registro tem um horário em UTC, com precisão de segundo, e campos para todos os sensores. Também guarda voltas, eventos (pausas, início, fim), o modelo do aparelho e o fuso do relógio.',
          en: 'FIT (Flexible and Interoperable Data Transfer) is the format in which Garmin, COROS, Suunto, Wahoo and many others record activities. It is binary and compact: a one-hour run fits in a few hundred kilobytes. Every record has a UTC time, accurate to the second, and fields for every sensor. It also stores laps, events (pauses, start, stop), the device model and the watch time zone.',
          es: 'El FIT (Flexible and Interoperable Data Transfer) es el formato en que Garmin, COROS, Suunto, Wahoo y muchos otros graban las actividades. Es binario y compacto: una carrera de una hora cabe en unos pocos cientos de kilobytes. Cada registro tiene una hora en UTC, con precisión de segundo, y campos para todos los sensores. También guarda vueltas, eventos (pausas, inicio, fin), el modelo del dispositivo y la zona horaria del reloj.',
        },
      },
      {
        p: {
          pt: 'É por isso que os editores de câmera, como o DJI Mimo e os apps da Insta360, pedem FIT: com ele, conseguem mostrar velocidade, frequência cardíaca, distância e altitude no tempo certo. O PaceTake lê o FIT original, recorta o trecho de cada clipe e grava um FIT novo com o horário já ajustado, sem mudar os valores medidos.',
          en: 'That is why camera editors such as DJI Mimo and the Insta360 apps ask for FIT: with it, they can show speed, heart rate, distance and altitude at the right time. PaceTake reads the original FIT, cuts the part of each clip and writes a new FIT with the time already adjusted, without changing the measured values.',
          es: 'Por eso los editores de cámara, como DJI Mimo y las apps de Insta360, piden FIT: con él pueden mostrar velocidad, frecuencia cardiaca, distancia y altitud en el momento correcto. PaceTake lee el FIT original, recorta el tramo de cada clip y escribe un FIT nuevo con la hora ya ajustada, sin cambiar los valores medidos.',
        },
      },
      { h2: { pt: 'GPX: bom para o mapa, limitado para o resto', en: 'GPX: good for the map, limited for the rest', es: 'GPX: bueno para el mapa, limitado para lo demás' } },
      {
        p: {
          pt: 'O GPX nasceu para trocar trajetos de GPS entre aparelhos. O padrão guarda latitude, longitude, altitude e horário de cada ponto. Frequência cardíaca, cadência e temperatura só entram por extensões, e cada app escreve e lê essas extensões de um jeito. Por isso, o mesmo GPX pode mostrar frequência cardíaca num editor e não em outro.',
          en: 'GPX was born to exchange GPS tracks between devices. The standard stores latitude, longitude, altitude and time for each point. Heart rate, cadence and temperature only come in through extensions, and each app writes and reads those extensions its own way. That is why the same GPX may show heart rate in one editor and not in another.',
          es: 'El GPX nació para intercambiar trayectos GPS entre dispositivos. El estándar guarda latitud, longitud, altitud y hora de cada punto. La frecuencia cardiaca, la cadencia y la temperatura solo entran por extensiones, y cada app las escribe y lee a su manera. Por eso, el mismo GPX puede mostrar la frecuencia cardiaca en un editor y no en otro.',
        },
      },
      {
        p: {
          pt: 'Para o Insta360 App e o Insta360 Studio, o PaceTake gera, junto com o FIT, um GPX alternativo de cada clipe (posição, altitude, horário, FC, cadência e temperatura). Ele serve como plano B quando o editor recusa o FIT. Veja o [guia do app Insta360](guide:insta360-app).',
          en: 'For the Insta360 app and Insta360 Studio, PaceTake generates, alongside the FIT, an alternative GPX for each clip (position, altitude, time, HR, cadence and temperature). It is a plan B when the editor rejects the FIT. See the [Insta360 app guide](guide:insta360-app).',
          es: 'Para la app Insta360 e Insta360 Studio, PaceTake genera, junto con el FIT, un GPX alternativo de cada clip (posición, altitud, hora, FC, cadencia y temperatura). Sirve como plan B cuando el editor rechaza el FIT. Mira la [guía de la app Insta360](guide:insta360-app).',
        },
      },
      { h2: { pt: 'TCX: o formato antigo de treino', en: 'TCX: the older workout format', es: 'TCX: el formato antiguo de entrenamiento' } },
      {
        p: {
          pt: 'O TCX (Training Center XML) veio de um programa antigo da Garmin e ainda é oferecido por muitos serviços. Guarda voltas, frequência cardíaca e cadência, mas é grande, perde campos em relação ao FIT e os editores de câmera em geral não o aceitam. Se só tiver TCX, volte ao app do relógio e procure o FIT.',
          en: 'TCX (Training Center XML) came from an old Garmin program and is still offered by many services. It stores laps, heart rate and cadence, but it is large, loses fields compared to FIT and camera editors generally do not accept it. If you only have TCX, go back to the watch app and look for the FIT.',
          es: 'El TCX (Training Center XML) vino de un programa antiguo de Garmin y aún lo ofrecen muchos servicios. Guarda vueltas, frecuencia cardiaca y cadencia, pero es grande, pierde campos respecto al FIT y los editores de cámara en general no lo aceptan. Si solo tienes TCX, vuelve a la app del reloj y busca el FIT.',
        },
      },
      { h2: { pt: 'Na prática', en: 'In practice', es: 'En la práctica' } },
      {
        ol: [
          {
            pt: 'Baixe o **FIT original** da atividade no app do relógio: veja como no [Garmin Connect](guide:export-garmin) e nos [outros apps](guide:export-other).',
            en: 'Download the **original FIT** of the activity from the watch app: see how in [Garmin Connect](guide:export-garmin) and [other apps](guide:export-other).',
            es: 'Descarga el **FIT original** de la actividad desde la app del reloj: mira cómo en [Garmin Connect](guide:export-garmin) y en [otras apps](guide:export-other).',
          },
          {
            pt: 'Evite converter de GPX ou TCX para FIT com outras ferramentas: a conversão não recupera o que o arquivo de origem não tinha.',
            en: 'Avoid converting GPX or TCX to FIT with other tools: conversion does not bring back what the source file did not have.',
            es: 'Evita convertir GPX o TCX a FIT con otras herramientas: la conversión no recupera lo que el archivo de origen no tenía.',
          },
          {
            pt: 'No PaceTake, use o FIT gerado de cada clipe. Recorra ao GPX só se o editor da Insta360 não aceitar o FIT.',
            en: 'In PaceTake, use the FIT generated for each clip. Fall back to GPX only if the Insta360 editor does not accept the FIT.',
            es: 'En PaceTake, usa el FIT generado de cada clip. Recurre al GPX solo si el editor de Insta360 no acepta el FIT.',
          },
        ],
      },
    ],
    related: ['export-garmin', 'export-other', 'insta360-studio'],
  },

  // --- Gravação -------------------------------------------------------------------------------------------
  {
    id: 'recording-tips',
    group: 'record',
    slug: { pt: 'como-gravar-para-ter-dados-no-video', en: 'how-to-record-for-data-overlays', es: 'como-grabar-para-tener-datos-en-el-video' },
    title: {
      pt: 'Como gravar corrida, pedal e trilha para ter dados no vídeo',
      en: 'How to film runs, rides and hikes for data overlays',
      es: 'Cómo grabar carrera, bici y trekking con datos en el vídeo',
    },
    description: {
      pt: 'Checklist antes, durante e depois da atividade para que o vídeo da câmera e os dados do relógio se encontrem sem retrabalho: relógio da câmera, GPS e arquivos originais.',
      en: 'A checklist before, during and after the activity so camera video and watch data line up without rework: camera clock, GPS and original files.',
      es: 'Lista para antes, durante y después de la actividad para que el vídeo de la cámara y los datos del reloj coincidan sin rehacer nada: reloj de la cámara, GPS y archivos.',
    },
    h1: {
      pt: 'Como gravar corrida, pedal e trilha para ter dados no vídeo',
      en: 'How to film runs, rides and hikes to get data on your video',
      es: 'Cómo grabar carrera, bici y trekking para tener datos en el vídeo',
    },
    lead: {
      pt: 'Quase todo problema de sincronia nasce antes de editar: relógio da câmera errado, atividade iniciada tarde ou um vídeo copiado pela galeria. Alguns cuidados simples na hora de gravar resolvem a maior parte deles.',
      en: 'Almost every sync problem starts before editing: a wrong camera clock, an activity started late or a video copied through the gallery. A few simple habits while recording solve most of them.',
      es: 'Casi todo problema de sincronía nace antes de editar: reloj de la cámara mal puesto, actividad iniciada tarde o un vídeo copiado por la galería. Unos cuidados sencillos al grabar resuelven la mayoría.',
    },
    card: {
      pt: 'O que fazer antes, durante e depois para os dados baterem.',
      en: 'What to do before, during and after so the data lines up.',
      es: 'Qué hacer antes, durante y después para que los datos cuadren.',
    },
    body: [
      { h2: { pt: 'Antes de sair', en: 'Before you go', es: 'Antes de salir' } },
      {
        ol: [
          {
            pt: '**Acerte o relógio da câmera.** Conectar a câmera ao app dela (DJI Mimo ou Insta360) costuma copiar a data e a hora do celular. Faça isso no dia, principalmente depois de viajar ou de trocar a bateria. Um relógio adiantado alguns segundos ainda se corrige no PaceTake; um fuso errado dá uma ou mais horas de diferença.',
            en: '**Set the camera clock.** Connecting the camera to its app (DJI Mimo or Insta360) usually copies the phone date and time. Do it on the day, especially after travelling or swapping the battery. A clock a few seconds off can still be corrected in PaceTake; a wrong time zone gives one or more hours of difference.',
            es: '**Pon en hora el reloj de la cámara.** Conectar la cámara a su app (DJI Mimo o Insta360) suele copiar la fecha y la hora del móvil. Hazlo el mismo día, sobre todo después de viajar o cambiar la batería. Un reloj adelantado unos segundos aún se corrige en PaceTake; una zona horaria errónea da una o más horas de diferencia.',
          },
          {
            pt: '**Espere o GPS do relógio fixar** antes de iniciar a atividade. Começar sem sinal gera os primeiros minutos com posição e velocidade imprecisas, e isso aparece no painel.',
            en: '**Wait for the watch GPS to lock** before starting the activity. Starting without a signal gives the first minutes imprecise position and speed, and that shows on the dashboard.',
            es: '**Espera a que el GPS del reloj fije** antes de iniciar la actividad. Empezar sin señal da los primeros minutos con posición y velocidad imprecisas, y eso se nota en el panel.',
          },
          {
            pt: '**Desligue a pausa automática** se quiser dados contínuos. Com ela, o relógio para de registrar nos semáforos e paradas, e o vídeo gravado nesses momentos fica sem valores novos.',
            en: '**Turn off auto pause** if you want continuous data. With it, the watch stops recording at traffic lights and stops, and video recorded in those moments gets no new values.',
            es: '**Desactiva la pausa automática** si quieres datos continuos. Con ella, el reloj deja de registrar en semáforos y paradas, y el vídeo grabado en esos momentos queda sin valores nuevos.',
          },
          {
            pt: '**Prefira gravação a cada segundo** no relógio, se ele oferecer (em alguns Garmin, "Gravação de dados: a cada segundo"). A gravação inteligente salva menos pontos e deixa o painel mais "aos saltos".',
            en: '**Prefer every-second recording** on the watch if it offers it (on some Garmins, "Data Recording: Every Second"). Smart recording saves fewer points and makes the dashboard jumpier.',
            es: '**Prefiere grabación cada segundo** en el reloj si lo ofrece (en algunos Garmin, "Grabación de datos: cada segundo"). La grabación inteligente guarda menos puntos y hace el panel más "a saltos".',
          },
        ],
      },
      { h2: { pt: 'Durante a atividade', en: 'During the activity', es: 'Durante la actividad' } },
      {
        ul: [
          {
            pt: '**Inicie o relógio antes de gravar** o primeiro clipe e pare só depois do último. O trecho de vídeo fora da atividade fica sem dados.',
            en: '**Start the watch before recording** the first clip and stop it only after the last one. Any video outside the activity has no data.',
            es: '**Inicia el reloj antes de grabar** el primer clip y páralo solo después del último. El tramo de vídeo fuera de la actividad queda sin datos.',
          },
          {
            pt: '**Grave um momento fácil de reconhecer**, como a largada, um toque na tela do relógio diante da câmera ou uma parada. Ele serve para conferir e ajustar a diferença entre os relógios depois.',
            en: '**Record a moment that is easy to recognise**, such as the start, tapping the watch in front of the camera or a stop. It helps you check and adjust the difference between the clocks later.',
            es: '**Graba un momento fácil de reconocer**, como la salida, tocar el reloj delante de la cámara o una parada. Sirve para comprobar y ajustar después la diferencia entre los relojes.',
          },
          {
            pt: '**Use velocidade normal.** Câmera lenta, timelapse, TimeShift e hyperlapse mudam o tempo do vídeo e não casam com os dados.',
            en: '**Use normal speed.** Slow motion, timelapse, TimeShift and hyperlapse change video time and do not match the data.',
            es: '**Usa velocidad normal.** La cámara lenta, el timelapse, el TimeShift y el hyperlapse cambian el tiempo del vídeo y no coinciden con los datos.',
          },
          {
            pt: 'Vários clipes curtos funcionam bem: cada um recebe o seu trecho da atividade. Veja [como trabalhar com vários clipes](guide:multiple-clips).',
            en: 'Several short clips work well: each one gets its own part of the activity. See [how to work with several clips](guide:multiple-clips).',
            es: 'Varios clips cortos funcionan bien: cada uno recibe su tramo de la actividad. Mira [cómo trabajar con varios clips](guide:multiple-clips).',
          },
        ],
      },
      { h2: { pt: 'Depois, ao copiar os arquivos', en: 'Afterwards, when copying files', es: 'Después, al copiar los archivos' } },
      {
        p: {
          pt: 'O início de cada clipe vem do **nome original** do arquivo (`DJI_AAAAMMDDHHMMSS…` na DJI e `VID_AAAAMMDD_HHMMSS…` na Insta360) e dos metadados. Copiar pela galeria do celular costuma trocar o nome por um número e apagar parte dos metadados.',
          en: 'The start of each clip comes from the **original file name** (`DJI_YYYYMMDDHHMMSS…` for DJI and `VID_YYYYMMDD_HHMMSS…` for Insta360) and the metadata. Copying through the phone gallery often replaces the name with a number and drops part of the metadata.',
          es: 'El inicio de cada clip viene del **nombre original** del archivo (`DJI_AAAAMMDDHHMMSS…` en DJI y `VID_AAAAMMDD_HHMMSS…` en Insta360) y de los metadatos. Copiar por la galería del móvil suele cambiar el nombre por un número y borrar parte de los metadatos.',
        },
      },
      {
        ul: [
          {
            pt: 'Copie direto do cartão de memória ou pelo álbum do app da câmera, sem editar.',
            en: 'Copy straight from the memory card or from the camera app album, without editing.',
            es: 'Copia directamente desde la tarjeta de memoria o desde el álbum de la app de la cámara, sin editar.',
          },
          {
            pt: 'Não exporte o vídeo por outro editor antes: a versão exportada ganha horário novo. No DJI Mimo, aplique o painel de dados no clipe aberto pelo álbum da câmera.',
            en: 'Do not export the video through another editor first: the exported version gets a new time. In DJI Mimo, add the data panel to the clip opened from the camera album.',
            es: 'No exportes el vídeo con otro editor antes: la versión exportada recibe una hora nueva. En DJI Mimo, añade el panel de datos al clip abierto desde el álbum de la cámara.',
          },
          {
            pt: 'Se o nome se perdeu, dá para recuperar o horário: veja [como achar o horário original](guide:original-time).',
            en: 'If the name was lost, you can still recover the time: see [how to find the original time](guide:original-time).',
            es: 'Si el nombre se perdió, aún puedes recuperar la hora: mira [cómo encontrar la hora original](guide:original-time).',
          },
        ],
      },
      { h2: { pt: 'Checklist rápido', en: 'Quick checklist', es: 'Lista rápida' } },
      {
        ul: [
          { pt: 'Relógio da câmera acertado no dia.', en: 'Camera clock set on the day.', es: 'Reloj de la cámara en hora ese día.' },
          { pt: 'GPS fixado antes de iniciar a atividade.', en: 'GPS locked before starting the activity.', es: 'GPS fijado antes de iniciar la actividad.' },
          { pt: 'Atividade iniciada antes do primeiro clipe e encerrada depois do último.', en: 'Activity started before the first clip and stopped after the last.', es: 'Actividad iniciada antes del primer clip y terminada después del último.' },
          { pt: 'Clipes em velocidade normal, com nomes originais.', en: 'Clips at normal speed, with original names.', es: 'Clips a velocidad normal, con nombres originales.' },
          { pt: 'FIT original exportado do app do relógio.', en: 'Original FIT exported from the watch app.', es: 'FIT original exportado desde la app del reloj.' },
        ],
      },
    ],
    related: ['multiple-clips', 'time-zones', 'out-of-sync'],
  },

  // --- Fuso horário ---------------------------------------------------------------------------------------
  {
    id: 'time-zones',
    group: 'sync',
    slug: { pt: 'fuso-horario-e-horario-de-verao', en: 'time-zones-and-daylight-saving', es: 'zona-horaria-y-horario-de-verano' },
    title: {
      pt: 'Fuso horário e horário de verão nos dados do vídeo',
      en: 'Time zones and daylight saving in video data',
      es: 'Zona horaria y horario de verano en los datos del vídeo',
    },
    description: {
      pt: 'Por que os dados aparecem com uma ou mais horas de diferença no vídeo, como relógio e câmera guardam o horário e como corrigir o fuso no PaceTake.',
      en: 'Why data shows up one or more hours off on the video, how the watch and the camera store time, and how to fix the time zone in PaceTake.',
      es: 'Por qué los datos aparecen con una o más horas de diferencia en el vídeo, cómo guardan la hora el reloj y la cámara y cómo corregir la zona horaria en PaceTake.',
    },
    h1: {
      pt: 'Fuso horário e horário de verão: quando os dados ficam horas fora do vídeo',
      en: 'Time zones and daylight saving: when data is hours off the video',
      es: 'Zona horaria y horario de verano: cuando los datos quedan horas fuera del vídeo',
    },
    lead: {
      pt: 'Se a diferença entre o vídeo e os dados é de exatamente uma hora, ou de três, quase sempre o problema é fuso horário, e não o relógio adiantado. Entender como cada aparelho guarda o horário deixa a correção simples.',
      en: 'If the difference between video and data is exactly one hour, or three, the problem is almost always the time zone, not a clock running fast. Understanding how each device stores time makes the fix simple.',
      es: 'Si la diferencia entre el vídeo y los datos es de exactamente una hora, o de tres, casi siempre el problema es la zona horaria, no un reloj adelantado. Entender cómo guarda la hora cada dispositivo simplifica la corrección.',
    },
    card: {
      pt: 'Diferença de horas inteiras? Quase sempre é o fuso.',
      en: 'Off by whole hours? It is almost always the time zone.',
      es: '¿Diferencia de horas enteras? Casi siempre es la zona horaria.',
    },
    body: [
      { h2: { pt: 'Como cada aparelho guarda o horário', en: 'How each device stores time', es: 'Cómo guarda la hora cada dispositivo' } },
      {
        ul: [
          {
            pt: '**Relógio esportivo (FIT):** cada registro tem o horário em **UTC**, o horário universal, sem fuso. O arquivo também anota a diferença para a hora local, mas o horário dos pontos é sempre UTC.',
            en: '**Sports watch (FIT):** every record has its time in **UTC**, universal time, without a time zone. The file also notes the offset to local time, but the time of the points is always UTC.',
            es: '**Reloj deportivo (FIT):** cada registro tiene la hora en **UTC**, la hora universal, sin zona horaria. El archivo también anota la diferencia con la hora local, pero la hora de los puntos es siempre UTC.',
          },
          {
            pt: '**Nome do arquivo da câmera:** `DJI_20261128114126…` ou `VID_20261128_114126…` trazem a **hora local do relógio da câmera**, sem dizer o fuso.',
            en: '**Camera file name:** `DJI_20261128114126…` or `VID_20261128_114126…` carry the **local time of the camera clock**, without saying the time zone.',
            es: '**Nombre del archivo de la cámara:** `DJI_20261128114126…` o `VID_20261128_114126…` llevan la **hora local del reloj de la cámara**, sin indicar la zona horaria.',
          },
          {
            pt: '**Metadados do vídeo:** o padrão MP4 prevê o horário de criação em UTC, mas muitas câmeras gravam ali a hora local. Por isso o mesmo campo pode estar certo num modelo e horas fora em outro.',
            en: '**Video metadata:** the MP4 standard expects the creation time in UTC, but many cameras write local time there. That is why the same field can be right on one model and hours off on another.',
            es: '**Metadatos del vídeo:** el estándar MP4 prevé la hora de creación en UTC, pero muchas cámaras escriben ahí la hora local. Por eso el mismo campo puede estar bien en un modelo y horas desfasado en otro.',
          },
        ],
      },
      {
        p: {
          pt: 'Para casar os dois, é preciso saber em que fuso estava o relógio da câmera. Com esse dado, o horário local do vídeo vira UTC e encontra o trecho certo da atividade.',
          en: 'To match the two, you need to know which time zone the camera clock was in. With that, the local video time becomes UTC and finds the right part of the activity.',
          es: 'Para emparejar ambos, hay que saber en qué zona horaria estaba el reloj de la cámara. Con ese dato, la hora local del vídeo pasa a UTC y encuentra el tramo correcto de la actividad.',
        },
      },
      { h2: { pt: 'Os casos mais comuns', en: 'The most common cases', es: 'Los casos más comunes' } },
      {
        table: {
          head: [
            { pt: 'Sintoma', en: 'Symptom', es: 'Síntoma' },
            { pt: 'Causa provável', en: 'Likely cause', es: 'Causa probable' },
          ],
          rows: [
            [
              { pt: 'Dados exatamente 1 h adiantados ou atrasados', en: 'Data exactly 1 h ahead or behind', es: 'Datos exactamente 1 h adelantados o atrasados' },
              { pt: 'Horário de verão: a câmera não mudou a hora quando o país mudou, ou mudou sem precisar', en: 'Daylight saving: the camera did not change its time when the country did, or changed it when it should not', es: 'Horario de verano: la cámara no cambió la hora cuando el país lo hizo, o la cambió sin necesidad' },
            ],
            [
              { pt: 'Diferença de várias horas inteiras', en: 'Several whole hours of difference', es: 'Diferencia de varias horas enteras' },
              { pt: 'Viagem: a câmera ficou no fuso de casa, ou o fuso informado não é o da câmera', en: 'Travel: the camera stayed on the home time zone, or the time zone entered is not the camera one', es: 'Viaje: la cámara se quedó en la zona horaria de casa, o la zona indicada no es la de la cámara' },
            ],
            [
              { pt: 'Diferença de 3 h no Brasil (ou do fuso local para UTC)', en: 'A 3 h difference in Brazil (or the local offset to UTC)', es: 'Diferencia de 3 h en Brasil (o del huso local a UTC)' },
              { pt: 'Um horário local foi tratado como UTC, ou o contrário', en: 'A local time was treated as UTC, or the other way round', es: 'Una hora local se trató como UTC, o al revés' },
            ],
            [
              { pt: 'Poucos segundos de diferença', en: 'A few seconds of difference', es: 'Pocos segundos de diferencia' },
              { pt: 'Não é fuso: os relógios da câmera e do relógio esportivo não batem', en: 'Not the time zone: the camera and watch clocks do not agree', es: 'No es la zona horaria: los relojes de la cámara y del reloj deportivo no coinciden' },
            ],
          ],
        },
      },
      {
        callout: {
          pt: 'O Brasil não adota horário de verão desde 2019. Câmeras compradas fora, ou que ficaram muito tempo sem conectar ao app, podem ainda ter regras antigas de fuso ou de horário de verão.',
          en: 'Brazil has not used daylight saving time since 2019. Cameras bought abroad, or that went a long time without connecting to the app, may still carry old time zone or daylight saving rules.',
          es: 'Brasil no usa horario de verano desde 2019. Las cámaras compradas fuera, o que pasaron mucho tiempo sin conectarse a la app, pueden tener aún reglas antiguas de zona horaria o de horario de verano.',
        },
      },
      { h2: { pt: 'Como corrigir no PaceTake', en: 'How to fix it in PaceTake', es: 'Cómo corregirlo en PaceTake' } },
      {
        ol: [
          {
            pt: 'Em **Conferir sincronização**, o PaceTake mostra a linha do tempo da atividade com cada clipe por cima. Um clipe fora da atividade, ou deslocado em horas inteiras, é sinal de fuso.',
            en: 'In **Check sync**, PaceTake shows the activity timeline with each clip on top. A clip outside the activity, or shifted by whole hours, is a sign of a time zone issue.',
            es: 'En **Revisar sincronización**, PaceTake muestra la línea de tiempo de la actividad con cada clip encima. Un clip fuera de la actividad, o desplazado horas enteras, es señal de zona horaria.',
          },
          {
            pt: 'Quando o horário do vídeo vem sem fuso, o PaceTake pede o fuso **uma vez só** para todos os clipes que precisam dele. Informe o fuso em que estava o relógio da câmera, que pode não ser o do lugar onde você gravou.',
            en: 'When the video time comes without a time zone, PaceTake asks for it **only once** for every clip that needs it. Enter the time zone the camera clock was set to, which may not be the one where you filmed.',
            es: 'Cuando la hora del vídeo llega sin zona horaria, PaceTake la pide **una sola vez** para todos los clips que la necesitan. Indica la zona en la que estaba el reloj de la cámara, que puede no ser la del lugar donde grabaste.',
          },
          {
            pt: 'Se a câmera ficou com o horário de verão errado, escolha um fuso com o deslocamento que ela usou de fato, que aparece entre parênteses na lista (por exemplo, Fernando de Noronha, UTC−2, em vez de Brasília, UTC−3).',
            en: 'If the camera had the wrong daylight saving setting, pick a time zone with the offset it actually used, shown in brackets in the list (for example, Fernando de Noronha, UTC−2, instead of Brasília, UTC−3).',
            es: 'Si la cámara tenía mal el horario de verano, elige una zona con el desfase que usó de hecho, que aparece entre paréntesis en la lista (por ejemplo, Fernando de Noronha, UTC−2, en lugar de Brasilia, UTC−3).',
          },
          {
            pt: 'Sobrou uma diferença de segundos? Ela é dos relógios, não do fuso: use o ajuste entre relógios, como explica o guia [dados fora de sincronia](guide:out-of-sync).',
            en: 'Is there a difference of seconds left? It comes from the clocks, not the time zone: use the clock adjustment, as explained in the [data out of sync](guide:out-of-sync) guide.',
            es: '¿Queda una diferencia de segundos? Viene de los relojes, no de la zona horaria: usa el ajuste entre relojes, como explica la guía [datos desincronizados](guide:out-of-sync).',
          },
        ],
      },
      { h2: { pt: 'Para evitar na próxima', en: 'To avoid it next time', es: 'Para evitarlo la próxima vez' } },
      {
        p: {
          pt: 'Conecte a câmera ao app dela no dia da gravação, já no lugar da atividade: o app acerta data, hora e fuso pelo celular. Em viagens, faça isso depois de o celular trocar de fuso. Veja mais cuidados em [como gravar para ter dados no vídeo](guide:recording-tips).',
          en: 'Connect the camera to its app on the day of recording, at the activity location: the app sets date, time and time zone from the phone. When travelling, do it after the phone switches time zone. See more tips in [how to record for data overlays](guide:recording-tips).',
          es: 'Conecta la cámara a su app el día de la grabación, ya en el lugar de la actividad: la app ajusta fecha, hora y zona horaria desde el móvil. En viajes, hazlo después de que el móvil cambie de zona. Mira más consejos en [cómo grabar para tener datos en el vídeo](guide:recording-tips).',
        },
      },
    ],
    related: ['out-of-sync', 'original-time', 'recording-tips'],
  },

  // --- Vários clipes --------------------------------------------------------------------------------------
  {
    id: 'multiple-clips',
    group: 'sync',
    slug: { pt: 'varios-clipes-de-uma-atividade', en: 'multiple-clips-one-activity', es: 'varios-clips-de-una-actividad' },
    title: {
      pt: 'Vários clipes de uma mesma atividade: como sincronizar todos',
      en: 'Many clips from one activity: how to sync them all',
      es: 'Varios clips de una actividad: cómo sincronizarlos todos',
    },
    description: {
      pt: 'Como preparar de uma vez os dados do relógio para todos os clipes de uma prova ou passeio, com um ajuste para todos e exceções só onde for preciso.',
      en: 'How to prepare watch data for every clip of a race or ride at once, with one adjustment for all and exceptions only where needed.',
      es: 'Cómo preparar de una vez los datos del reloj para todos los clips de una carrera o salida, con un ajuste para todos y excepciones solo donde haga falta.',
    },
    h1: {
      pt: 'Vários clipes de uma mesma atividade: como sincronizar todos de uma vez',
      en: 'Many clips from one activity: how to sync them all at once',
      es: 'Varios clips de una misma actividad: cómo sincronizarlos todos a la vez',
    },
    lead: {
      pt: 'Numa prova ou num pedal longo, é comum gravar vários clipes curtos em vez de um vídeo contínuo. Cada clipe precisa do seu próprio trecho da atividade, começando no segundo certo. O PaceTake trata todos no mesmo projeto.',
      en: 'In a race or a long ride, it is common to record several short clips instead of one continuous video. Each clip needs its own part of the activity, starting at the right second. PaceTake handles them all in the same project.',
      es: 'En una carrera o una salida larga, es habitual grabar varios clips cortos en lugar de un vídeo continuo. Cada clip necesita su propio tramo de la actividad, empezando en el segundo correcto. PaceTake los trata todos en el mismo proyecto.',
    },
    card: {
      pt: 'Uma atividade, até 10 clipes, um arquivo para cada.',
      en: 'One activity, up to 10 clips, one file for each.',
      es: 'Una actividad, hasta 10 clips, un archivo para cada uno.',
    },
    body: [
      { h2: { pt: 'Por que um arquivo por clipe', en: 'Why one file per clip', es: 'Por qué un archivo por clip' } },
      {
        p: {
          pt: 'Editores como o DJI Mimo e os apps da Insta360 esperam que o arquivo de dados comece junto com o vídeo, ou casam os dois pelo horário. Com uma atividade de duas horas e um clipe de 40 segundos no meio, o editor ou recusa o arquivo ou mostra os dados do começo da atividade. O PaceTake recorta, para cada clipe, só o trecho que corresponde a ele, já com o ajuste de horário aplicado.',
          en: 'Editors such as DJI Mimo and the Insta360 apps expect the data file to start with the video, or match the two by time. With a two-hour activity and a 40-second clip in the middle, the editor either rejects the file or shows data from the start of the activity. PaceTake cuts, for each clip, only the part that matches it, with the time adjustment already applied.',
          es: 'Editores como DJI Mimo y las apps de Insta360 esperan que el archivo de datos empiece con el vídeo, o emparejan ambos por la hora. Con una actividad de dos horas y un clip de 40 segundos en medio, el editor rechaza el archivo o muestra los datos del inicio de la actividad. PaceTake recorta, para cada clip, solo el tramo que le corresponde, con el ajuste de hora ya aplicado.',
        },
      },
      { h2: { pt: 'Passo a passo', en: 'Step by step', es: 'Paso a paso' } },
      {
        ol: [
          {
            pt: '[Abra o PaceTake](app), escolha o editor e adicione o FIT da atividade.',
            en: '[Open PaceTake](app), choose the editor and add the activity FIT.',
            es: '[Abre PaceTake](app), elige el editor y añade el FIT de la actividad.',
          },
          {
            pt: 'Adicione todos os vídeos de uma vez, até 10 por projeto. Prévias de baixa resolução (LRV e LRF) e as duas lentes de um vídeo 360° (`_00_` e `_10_`) são agrupadas automaticamente numa gravação só.',
            en: 'Add all the videos at once, up to 10 per project. Low-resolution previews (LRV and LRF) and the two lenses of a 360° video (`_00_` and `_10_`) are automatically grouped into a single recording.',
            es: 'Añade todos los vídeos a la vez, hasta 10 por proyecto. Las vistas previas de baja resolución (LRV y LRF) y las dos lentes de un vídeo 360° (`_00_` y `_10_`) se agrupan automáticamente en una sola grabación.',
          },
          {
            pt: 'Em **Conferir sincronização**, veja todos os clipes na linha do tempo da atividade. Só os clipes com pendência pedem alguma informação.',
            en: 'In **Check sync**, see every clip on the activity timeline. Only clips with a pending issue ask for information.',
            es: 'En **Revisar sincronización**, ve todos los clips en la línea de tiempo de la actividad. Solo los clips con algo pendiente piden información.',
          },
          {
            pt: 'Se os dados estiverem alguns segundos fora, faça o **ajuste entre relógios** uma vez, num clipe em que dê para ver bem um acontecimento. O ajuste vale para todos os clipes, porque a diferença entre os relógios é a mesma no dia todo.',
            en: 'If the data is a few seconds off, do the **clock adjustment** once, on a clip where an event is easy to see. The adjustment applies to every clip, because the difference between the clocks is the same all day.',
            es: 'Si los datos están unos segundos desfasados, haz el **ajuste entre relojes** una vez, en un clip donde se vea bien un momento concreto. El ajuste vale para todos los clips, porque la diferencia entre los relojes es la misma todo el día.',
          },
          {
            pt: 'Um clipe que precise de outro valor (por exemplo, gravado com outra câmera) ganha uma **exceção de ajuste** só dele.',
            en: 'A clip that needs a different value (for example, recorded with another camera) gets an **adjustment exception** of its own.',
            es: 'Un clip que necesite otro valor (por ejemplo, grabado con otra cámara) recibe una **excepción de ajuste** solo para él.',
          },
          {
            pt: 'Em **Baixar e usar**, baixe o arquivo de cada clipe ou o ZIP com todos, que traz também um relatório e um manifesto com o que foi feito em cada um.',
            en: 'In **Download and use**, download the file for each clip or the ZIP with all of them, which also includes a report and a manifest of what was done for each one.',
            es: 'En **Descargar y usar**, descarga el archivo de cada clip o el ZIP con todos, que incluye además un informe y un manifiesto con lo que se hizo en cada uno.',
          },
        ],
      },
      { h2: { pt: 'Clipes que pedem atenção', en: 'Clips that need attention', es: 'Clips que piden atención' } },
      {
        ul: [
          {
            pt: '**Sem correspondência:** o clipe cai fora da atividade. Confira o fuso (veja [fuso horário e horário de verão](guide:time-zones)) ou se o FIT é da atividade certa.',
            en: '**No match:** the clip falls outside the activity. Check the time zone (see [time zones and daylight saving](guide:time-zones)) or whether the FIT is from the right activity.',
            es: '**Sin coincidencia:** el clip queda fuera de la actividad. Revisa la zona horaria (mira [zona horaria y horario de verano](guide:time-zones)) o si el FIT es de la actividad correcta.',
          },
          {
            pt: '**Cobertura parcial:** parte do clipe ficou antes do início ou depois do fim da atividade. O PaceTake avisa quantos segundos ficam sem dados e deixa gerar com o que existe.',
            en: '**Partial coverage:** part of the clip is before the start or after the end of the activity. PaceTake tells you how many seconds have no data and lets you generate with what exists.',
            es: '**Cobertura parcial:** parte del clip queda antes del inicio o después del fin de la actividad. PaceTake avisa cuántos segundos quedan sin datos y deja generar con lo que hay.',
          },
          {
            pt: '**Cópia da galeria:** o nome virou um número. Cole o nome original ou informe o horário com segundos: veja [como achar o horário original](guide:original-time).',
            en: '**Gallery copy:** the name became a number. Paste the original name or enter the time with seconds: see [how to find the original time](guide:original-time).',
            es: '**Copia de la galería:** el nombre pasó a ser un número. Pega el nombre original o indica la hora con segundos: mira [cómo encontrar la hora original](guide:original-time).',
          },
          {
            pt: '**Sinais de vídeo editado:** o clipe parece exportado por outro app. Prefira a filmagem original.',
            en: '**Signs of an edited video:** the clip looks exported by another app. Prefer the original footage.',
            es: '**Señales de vídeo editado:** el clip parece exportado por otra app. Prefiere la grabación original.',
          },
        ],
      },
      { h2: { pt: 'Mais de 10 clipes', en: 'More than 10 clips', es: 'Más de 10 clips' } },
      {
        p: {
          pt: 'Divida em projetos de até 10 clipes, usando o mesmo FIT em todos. Anote o valor do ajuste entre relógios do primeiro projeto e repita nos outros: como é a mesma câmera e o mesmo relógio, o valor não muda. O PaceTake sempre parte do FIT original, então gerar de novo nunca aplica o ajuste duas vezes.',
          en: 'Split into projects of up to 10 clips, using the same FIT in all of them. Note the clock adjustment value from the first project and repeat it in the others: since it is the same camera and the same watch, the value does not change. PaceTake always starts from the original FIT, so generating again never applies the adjustment twice.',
          es: 'Divide en proyectos de hasta 10 clips, usando el mismo FIT en todos. Anota el valor del ajuste entre relojes del primer proyecto y repítelo en los demás: como es la misma cámara y el mismo reloj, el valor no cambia. PaceTake siempre parte del FIT original, así que generar de nuevo nunca aplica el ajuste dos veces.',
        },
      },
    ],
    related: ['out-of-sync', 'recording-tips', 'time-zones'],
  },
];
