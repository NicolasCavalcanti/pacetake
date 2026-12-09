// Textos das páginas institucionais (Sobre, Contato, Termos de uso) e do índice de guias, nos três idiomas.
import type { GuideGroup, Tri } from './types';

export const GUIDES_PAGE = {
  title: { pt: 'Guias do PaceTake: dados do relógio no vídeo', en: 'PaceTake guides: watch data on your video', es: 'Guías de PaceTake: datos del reloj en el vídeo' },
  description: {
    pt: 'Guias para colocar os dados do relógio no vídeo: exportar o FIT, gravar do jeito certo, acertar fuso e horário e importar no DJI Mimo e nos apps da Insta360.',
    en: 'Guides to put your watch data on video: export the FIT, record the right way, fix time zone and time, and import into DJI Mimo and the Insta360 apps.',
    es: 'Guías para poner los datos del reloj en el vídeo: exportar el FIT, grabar bien, ajustar zona horaria y hora e importar en DJI Mimo y las apps de Insta360.',
  },
  h1: { pt: 'Guias', en: 'Guides', es: 'Guías' },
  lead: {
    pt: 'Tudo o que você precisa para levar velocidade, frequência cardíaca, distância e altitude do relógio para o vídeo da câmera, do arquivo da atividade até o editor.',
    en: 'Everything you need to take speed, heart rate, distance and altitude from your watch to your camera video, from the activity file to the editor.',
    es: 'Todo lo que necesitas para llevar velocidad, frecuencia cardiaca, distancia y altitud del reloj al vídeo de la cámara, desde el archivo de la actividad hasta el editor.',
  },
  groups: {
    record: { pt: 'Antes de gravar', en: 'Before recording', es: 'Antes de grabar' },
    export: { pt: 'Exportar a atividade do relógio', en: 'Export the activity from your watch', es: 'Exportar la actividad del reloj' },
    sync: { pt: 'Horário e sincronização', en: 'Time and sync', es: 'Hora y sincronización' },
    editors: { pt: 'Importar no editor de vídeo', en: 'Import into the video editor', es: 'Importar en el editor de vídeo' },
  } satisfies Record<GuideGroup, Tri>,
} as const;

/** Ordem das seções no índice de guias: na ordem em que a pessoa faz as coisas. */
export const GUIDE_GROUP_ORDER: GuideGroup[] = ['record', 'export', 'sync', 'editors'];

export const ABOUT_PAGE = {
  title: { pt: 'Sobre o PaceTake', en: 'About PaceTake', es: 'Acerca de PaceTake' },
  description: {
    pt: 'Quem faz o PaceTake, por que ele existe, como é testado e como se mantém gratuito: uma ferramenta independente para sincronizar dados do relógio com vídeos.',
    en: 'Who makes PaceTake, why it exists, how it is tested and how it stays free: an independent tool to sync watch data with videos.',
    es: 'Quién hace PaceTake, por qué existe, cómo se prueba y cómo se mantiene gratuito: una herramienta independiente para sincronizar datos del reloj con vídeos.',
  },
  h1: { pt: 'Sobre o PaceTake', en: 'About PaceTake', es: 'Acerca de PaceTake' },
  lead: {
    pt: 'O PaceTake nasceu de um problema simples: os editores das câmeras de ação aceitam os dados do relógio, mas quase nunca no tempo certo.',
    en: 'PaceTake came from a simple problem: action camera editors accept watch data, but hardly ever at the right time.',
    es: 'PaceTake nació de un problema sencillo: los editores de las cámaras de acción aceptan los datos del reloj, pero casi nunca en el momento correcto.',
  },
  whoH: { pt: 'Quem faz', en: 'Who makes it', es: 'Quién lo hace' },
  whoNamed: {
    pt: 'O PaceTake é um projeto independente, criado e mantido por **{owner}**. O código é aberto e pode ser lido no [GitHub]({repo}).',
    en: 'PaceTake is an independent project, created and maintained by **{owner}**. The code is open and can be read on [GitHub]({repo}).',
    es: 'PaceTake es un proyecto independiente, creado y mantenido por **{owner}**. El código es abierto y se puede leer en [GitHub]({repo}).',
  },
  whoAnon: {
    pt: 'O PaceTake é um projeto independente, criado e mantido por **um desenvolvedor independente**. O código é aberto e pode ser lido no [GitHub]({repo}).',
    en: 'PaceTake is an independent project, created and maintained by **an independent developer**. The code is open and can be read on [GitHub]({repo}).',
    es: 'PaceTake es un proyecto independiente, creado y mantenido por **un desarrollador independiente**. El código es abierto y se puede leer en [GitHub]({repo}).',
  },
  whyH: { pt: 'Por que ele existe', en: 'Why it exists', es: 'Por qué existe' },
  why: [
    {
      pt: 'O DJI Mimo, o app da Insta360 e o Insta360 Studio conseguem mostrar velocidade, frequência cardíaca e altitude sobre o vídeo a partir de um arquivo FIT. Na prática, esbarram em detalhes: o arquivo precisa começar junto com o clipe, o horário da câmera vem sem fuso, a cópia da galeria perde o nome original, e poucos segundos de diferença bastam para o editor recusar os dados.',
      en: 'DJI Mimo, the Insta360 app and Insta360 Studio can show speed, heart rate and altitude over the video from a FIT file. In practice, they trip over details: the file has to start with the clip, the camera time has no time zone, a gallery copy loses the original name, and a few seconds of difference are enough for the editor to reject the data.',
      es: 'DJI Mimo, la app de Insta360 e Insta360 Studio pueden mostrar velocidad, frecuencia cardiaca y altitud sobre el vídeo a partir de un archivo FIT. En la práctica, tropiezan con detalles: el archivo tiene que empezar con el clip, la hora de la cámara llega sin zona horaria, la copia de la galería pierde el nombre original y unos pocos segundos de diferencia bastan para que el editor rechace los datos.',
    },
    {
      pt: 'O PaceTake resolve essa parte: lê a atividade e os vídeos, mostra cada clipe na linha do tempo, pede só o que falta e gera um arquivo por clipe, já ajustado, com instruções para o editor que você usa.',
      en: 'PaceTake handles that part: it reads the activity and the videos, shows each clip on the timeline, asks only for what is missing and generates one file per clip, already adjusted, with instructions for the editor you use.',
      es: 'PaceTake resuelve esa parte: lee la actividad y los vídeos, muestra cada clip en la línea de tiempo, pide solo lo que falta y genera un archivo por clip, ya ajustado, con instrucciones para el editor que usas.',
    },
  ],
  principlesH: { pt: 'Princípios', en: 'Principles', es: 'Principios' },
  principles: [
    {
      pt: '**Seus arquivos não saem do aparelho.** Todo o processamento acontece no navegador. Não há servidor que receba atividades, rotas ou vídeos. Veja a [política de privacidade](page:privacy).',
      en: '**Your files never leave your device.** All processing happens in the browser. There is no server receiving activities, routes or videos. See the [privacy policy](page:privacy).',
      es: '**Tus archivos no salen del dispositivo.** Todo el procesamiento ocurre en el navegador. No hay servidor que reciba actividades, rutas ni vídeos. Mira la [política de privacidad](page:privacy).',
    },
    {
      pt: '**Gratuito e sem cadastro.** Não existe versão paga nem recurso bloqueado.',
      en: '**Free and with no sign-up.** There is no paid version and no locked feature.',
      es: '**Gratuito y sin registro.** No hay versión de pago ni funciones bloqueadas.',
    },
    {
      pt: '**Nunca inventa dados.** Se um trecho do vídeo não tem dados da atividade, o PaceTake avisa em vez de preencher.',
      en: '**It never makes data up.** If part of the video has no activity data, PaceTake tells you instead of filling it in.',
      es: '**Nunca inventa datos.** Si un tramo del vídeo no tiene datos de la actividad, PaceTake avisa en lugar de rellenarlo.',
    },
    {
      pt: '**Diz o que foi testado.** A [matriz de compatibilidade](page:compatibility) registra cada teste real com câmera, versão do editor e resultado.',
      en: '**It says what was tested.** The [compatibility matrix](page:compatibility) records each real test with camera, editor version and result.',
      es: '**Dice lo que se probó.** La [matriz de compatibilidad](page:compatibility) registra cada prueba real con cámara, versión del editor y resultado.',
    },
  ],
  fundingH: { pt: 'Como o PaceTake se mantém', en: 'How PaceTake is funded', es: 'Cómo se mantiene PaceTake' },
  funding: {
    pt: 'O site pode exibir anúncios do Google AdSense nos guias, sempre identificados e só depois da sua permissão, e nunca dentro da ferramenta. Os anúncios não influenciam o conteúdo dos guias, e o PaceTake não recebe nada das marcas citadas.',
    en: 'The site may show Google AdSense ads in the guides, always labelled and only after your permission, and never inside the tool. Ads do not influence the content of the guides, and PaceTake receives nothing from the brands mentioned.',
    es: 'El sitio puede mostrar anuncios de Google AdSense en las guías, siempre identificados y solo después de tu permiso, y nunca dentro de la herramienta. Los anuncios no influyen en el contenido de las guías, y PaceTake no recibe nada de las marcas citadas.',
  },
  independenceH: { pt: 'Independência', en: 'Independence', es: 'Independencia' },
  independence: {
    pt: 'O PaceTake não tem vínculo com a DJI, a Insta360, a Garmin ou outras marcas citadas no site. Os nomes aparecem só para dizer com quais produtos ele funciona.',
    en: 'PaceTake has no affiliation with DJI, Insta360, Garmin or other brands mentioned on the site. The names appear only to say which products it works with.',
    es: 'PaceTake no tiene vínculo con DJI, Insta360, Garmin ni otras marcas citadas en el sitio. Los nombres aparecen solo para indicar con qué productos funciona.',
  },
  talkH: { pt: 'Fale com a gente', en: 'Get in touch', es: 'Escríbenos' },
  talk: {
    pt: 'Encontrou um erro, tem uma câmera ou editor que não funcionou, ou quer sugerir um guia? Veja a [página de contato](page:contact).',
    en: 'Found a bug, have a camera or editor that did not work, or want to suggest a guide? See the [contact page](page:contact).',
    es: '¿Encontraste un error, tienes una cámara o editor que no funcionó o quieres sugerir una guía? Mira la [página de contacto](page:contact).',
  },
} as const;

export const CONTACT_PAGE = {
  title: { pt: 'Contato · PaceTake', en: 'Contact · PaceTake', es: 'Contacto · PaceTake' },
  description: {
    pt: 'Como falar com o PaceTake: relatar um problema, contar se o arquivo funcionou no seu editor, sugerir um guia ou tirar dúvidas sobre privacidade.',
    en: 'How to reach PaceTake: report a problem, tell us whether the file worked in your editor, suggest a guide or ask about privacy.',
    es: 'Cómo hablar con PaceTake: informar de un problema, contar si el archivo funcionó en tu editor, sugerir una guía o preguntar sobre privacidad.',
  },
  h1: { pt: 'Contato', en: 'Contact', es: 'Contacto' },
  lead: {
    pt: 'Relatos de câmeras e editores que funcionaram, ou não, são o que mais ajuda o PaceTake a melhorar. Use o canal abaixo para problemas, sugestões de guias e dúvidas sobre privacidade.',
    en: 'Reports of cameras and editors that worked, or did not, are what helps PaceTake improve the most. Use the channel below for problems, guide suggestions and privacy questions.',
    es: 'Los informes de cámaras y editores que funcionaron, o no, son lo que más ayuda a mejorar PaceTake. Usa el canal de abajo para problemas, sugerencias de guías y dudas sobre privacidad.',
  },
  emailH: { pt: 'E-mail', en: 'Email', es: 'Correo' },
  email: { pt: 'Escreva para', en: 'Write to', es: 'Escribe a' },
  issuesH: { pt: 'Relatar um problema ou sugerir melhorias', en: 'Report a problem or suggest improvements', es: 'Informar de un problema o sugerir mejoras' },
  issues: {
    pt: 'Abra uma conversa nas [issues do PaceTake no GitHub]({issues}). Precisa de uma conta GitHub gratuita, e o que você escrever fica público.',
    en: 'Open a thread in the [PaceTake issues on GitHub]({issues}). It needs a free GitHub account, and what you write is public.',
    es: 'Abre una conversación en las [issues de PaceTake en GitHub]({issues}). Necesita una cuenta gratuita de GitHub, y lo que escribas queda público.',
  },
  includeH: { pt: 'O que ajuda a resolver mais rápido', en: 'What helps solve it faster', es: 'Qué ayuda a resolverlo más rápido' },
  include: [
    { pt: 'O editor (DJI Mimo, app Insta360 ou Insta360 Studio) e a versão dele.', en: 'The editor (DJI Mimo, Insta360 app or Insta360 Studio) and its version.', es: 'El editor (DJI Mimo, app Insta360 o Insta360 Studio) y su versión.' },
    { pt: 'O modelo da câmera e do relógio.', en: 'The camera and watch models.', es: 'El modelo de la cámara y del reloj.' },
    { pt: 'O sistema (Android, iPhone, Windows ou Mac) e o navegador.', en: 'The system (Android, iPhone, Windows or Mac) and the browser.', es: 'El sistema (Android, iPhone, Windows o Mac) y el navegador.' },
    { pt: 'A mensagem de erro, se apareceu, ou o resumo copiado na etapa Baixar e usar.', en: 'The error message, if one showed up, or the summary copied in the Download and use step.', es: 'El mensaje de error, si apareció, o el resumen copiado en el paso Descargar y usar.' },
  ],
  privacyNote: {
    pt: 'Não envie seus arquivos FIT ou vídeos sem necessidade: eles podem conter a sua rota e horários. Se for preciso, combine antes uma forma de envio.',
    en: 'Do not send your FIT files or videos unless needed: they may contain your route and times. If needed, agree on a way to send them first.',
    es: 'No envíes tus archivos FIT o vídeos sin necesidad: pueden contener tu ruta y horarios. Si hace falta, acordad antes una forma de envío.',
  },
} as const;

export const TERMS_PAGE = {
  title: { pt: 'Termos de uso do PaceTake', en: 'PaceTake terms of use', es: 'Términos de uso de PaceTake' },
  description: {
    pt: 'Regras de uso do site e da ferramenta PaceTake: uso gratuito, responsabilidade pelos arquivos, marcas de terceiros, anúncios e limitação de garantia.',
    en: 'Rules for using the PaceTake site and tool: free use, responsibility for files, third-party trademarks, ads and limitation of warranty.',
    es: 'Reglas de uso del sitio y la herramienta PaceTake: uso gratuito, responsabilidad sobre los archivos, marcas de terceros, anuncios y limitación de garantía.',
  },
  h1: { pt: 'Termos de uso', en: 'Terms of use', es: 'Términos de uso' },
  lead: {
    pt: 'Ao usar o site e a ferramenta PaceTake, você concorda com estes termos. Eles são curtos de propósito.',
    en: 'By using the PaceTake site and tool, you agree to these terms. They are short on purpose.',
    es: 'Al usar el sitio y la herramienta PaceTake, aceptas estos términos. Son breves a propósito.',
  },
  sections: [
    {
      h: { pt: 'O serviço', en: 'The service', es: 'El servicio' },
      p: {
        pt: 'O PaceTake é uma ferramenta gratuita que roda no seu navegador e gera arquivos FIT e GPX derivados de uma atividade, ajustados ao horário de cada vídeo. Não há cadastro, e os arquivos não são enviados para servidores do PaceTake.',
        en: 'PaceTake is a free tool that runs in your browser and generates FIT and GPX files derived from an activity, adjusted to the time of each video. There is no sign-up, and files are not sent to PaceTake servers.',
        es: 'PaceTake es una herramienta gratuita que funciona en tu navegador y genera archivos FIT y GPX derivados de una actividad, ajustados a la hora de cada vídeo. No hay registro, y los archivos no se envían a servidores de PaceTake.',
      },
    },
    {
      h: { pt: 'Uso permitido', en: 'Permitted use', es: 'Uso permitido' },
      p: {
        pt: 'Você pode usar o PaceTake para fins pessoais ou profissionais, com arquivos que você tem o direito de usar. Não é permitido tentar sobrecarregar o site, contornar as medidas de segurança ou usar o nome PaceTake para se passar pelo projeto.',
        en: 'You may use PaceTake for personal or professional purposes, with files you have the right to use. You may not try to overload the site, get around its security measures or use the PaceTake name to pass yourself off as the project.',
        es: 'Puedes usar PaceTake con fines personales o profesionales, con archivos que tengas derecho a usar. No está permitido intentar sobrecargar el sitio, eludir sus medidas de seguridad ni usar el nombre PaceTake para hacerse pasar por el proyecto.',
      },
    },
    {
      h: { pt: 'Seus arquivos', en: 'Your files', es: 'Tus archivos' },
      p: {
        pt: 'Os arquivos de entrada e os gerados continuam seus. Como tudo acontece no seu aparelho, guardar cópias dos originais é responsabilidade sua. O PaceTake sempre parte do arquivo original e não o altera.',
        en: 'Input files and generated files remain yours. Since everything happens on your device, keeping copies of the originals is your responsibility. PaceTake always starts from the original file and does not change it.',
        es: 'Los archivos de entrada y los generados siguen siendo tuyos. Como todo ocurre en tu dispositivo, guardar copias de los originales es responsabilidad tuya. PaceTake siempre parte del archivo original y no lo modifica.',
      },
    },
    {
      h: { pt: 'Sem garantia', en: 'No warranty', es: 'Sin garantía' },
      p: {
        pt: 'O PaceTake é oferecido "como está". O projeto se esforça para que os arquivos funcionem e registra os testes na matriz de compatibilidade, mas não garante que um editor de terceiros vá aceitar o arquivo, nem que os dados estejam livres de erros dos próprios aparelhos. Não use os dados para decisões de segurança, saúde ou arbitragem de competições.',
        en: 'PaceTake is provided "as is". The project works to make the files function and records tests in the compatibility matrix, but it does not guarantee that a third-party editor will accept the file, nor that the data is free from errors of the devices themselves. Do not use the data for safety, health or race-judging decisions.',
        es: 'PaceTake se ofrece "tal cual". El proyecto se esfuerza para que los archivos funcionen y registra las pruebas en la matriz de compatibilidad, pero no garantiza que un editor de terceros acepte el archivo, ni que los datos estén libres de errores de los propios dispositivos. No uses los datos para decisiones de seguridad, salud o arbitraje de competiciones.',
      },
    },
    {
      h: { pt: 'Limitação de responsabilidade', en: 'Limitation of liability', es: 'Limitación de responsabilidad' },
      p: {
        pt: 'Na medida permitida pela lei, o PaceTake e quem o mantém não respondem por perdas decorrentes do uso ou da impossibilidade de uso do site, da ferramenta ou dos arquivos gerados.',
        en: 'To the extent permitted by law, PaceTake and its maintainer are not liable for losses arising from the use of, or the inability to use, the site, the tool or the generated files.',
        es: 'En la medida permitida por la ley, PaceTake y quien lo mantiene no responden por pérdidas derivadas del uso o de la imposibilidad de uso del sitio, la herramienta o los archivos generados.',
      },
    },
    {
      h: { pt: 'Marcas de terceiros', en: 'Third-party trademarks', es: 'Marcas de terceros' },
      p: {
        pt: 'DJI, Insta360, Garmin e as outras marcas citadas pertencem aos seus donos e aparecem só para indicar compatibilidade. O PaceTake não tem vínculo com essas empresas, e as capturas de tela de apps de terceiros servem apenas para orientar o uso.',
        en: 'DJI, Insta360, Garmin and the other brands mentioned belong to their owners and appear only to indicate compatibility. PaceTake has no affiliation with these companies, and screenshots of third-party apps are only there to guide you.',
        es: 'DJI, Insta360, Garmin y las demás marcas citadas pertenecen a sus dueños y aparecen solo para indicar compatibilidad. PaceTake no tiene vínculo con estas empresas, y las capturas de pantalla de apps de terceros sirven solo para orientar el uso.',
      },
    },
    {
      h: { pt: 'Anúncios e links externos', en: 'Ads and external links', es: 'Anuncios y enlaces externos' },
      p: {
        pt: 'Os guias podem exibir anúncios do Google AdSense, identificados como publicidade. Anúncios e links externos levam a sites de terceiros, com os próprios termos e políticas. O PaceTake não responde pelo conteúdo deles. Detalhes na [política de privacidade](page:privacy).',
        en: 'The guides may show Google AdSense ads, labelled as advertising. Ads and external links lead to third-party sites, with their own terms and policies. PaceTake is not responsible for their content. Details in the [privacy policy](page:privacy).',
        es: 'Las guías pueden mostrar anuncios de Google AdSense, identificados como publicidad. Los anuncios y enlaces externos llevan a sitios de terceros, con sus propios términos y políticas. PaceTake no responde por su contenido. Detalles en la [política de privacidad](page:privacy).',
      },
    },
    {
      h: { pt: 'Código aberto', en: 'Open source', es: 'Código abierto' },
      p: {
        pt: 'O código do PaceTake é público no [GitHub]({repo}). Estes termos tratam do site e da ferramenta publicados neste endereço.',
        en: 'The PaceTake code is public on [GitHub]({repo}). These terms cover the site and tool published at this address.',
        es: 'El código de PaceTake es público en [GitHub]({repo}). Estos términos se refieren al sitio y la herramienta publicados en esta dirección.',
      },
    },
    {
      h: { pt: 'Mudanças', en: 'Changes', es: 'Cambios' },
      p: {
        pt: 'Estes termos podem ser atualizados. A data da última revisão fica no fim da página. Dúvidas: [contato](page:contact).',
        en: 'These terms may be updated. The date of the last revision is at the bottom of the page. Questions: [contact](page:contact).',
        es: 'Estos términos pueden actualizarse. La fecha de la última revisión está al final de la página. Dudas: [contacto](page:contact).',
      },
    },
  ],
} as const;
