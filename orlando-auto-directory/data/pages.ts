import type { Lang } from "@/lib/types";

/**
 * Copy for the "Claim your business" page and the advertising media kit.
 * No traffic numbers or prices are stated: the site has no analytics yet.
 */
export interface ClaimPage {
  title: string;
  intro: string;
  benefitsHeading: string;
  benefits: string[];
  stepsHeading: string;
  steps: string[];
  verifiedHeading: string;
  verifiedText: string;
  sendHeading: string;
  sendList: string[];
  notListed: string;
  button: string;
  mailSubject: string;
  mailBody: string;
}

export interface MediaKit {
  title: string;
  intro: string;
  aboutHeading: string;
  about: string[];
  audienceHeading: string;
  audience: string[];
  trafficNote: string;
  formatsHeading: string;
  colPage: string;
  colFormats: string;
  placements: { page: string; formats: string }[];
  formatsNote: string;
  optionsHeading: string;
  options: string[];
  ratesNote: string;
  guidelinesHeading: string;
  guidelines: string[];
  button: string;
  mailSubject: string;
  mailBody: string;
}

export const claimPage: Record<Lang, ClaimPage> = {
  en: {
    title: "Claim your business",
    intro: "Own or manage a shop listed here? Claim it to correct your details, add photos and ask for the Verified badge.",
    benefitsHeading: "What claiming lets you do",
    benefits: [
      "Correct the name, address, phone, website and opening hours.",
      "Add photos of your shop.",
      "Choose the services that describe your business.",
      "Ask for the Verified badge.",
    ],
    stepsHeading: "How it works",
    steps: [
      "Open your listing and use the Claim this listing button, or email us.",
      "Tell us the business name, the address, your phone number and a link to your Google Maps listing or website.",
      "We review what you send and update the listing.",
      "When the details match your own public listing or website, the listing is marked Verified.",
    ],
    verifiedHeading: "What Verified means",
    verifiedText:
      "A Verified badge means the address, the phone and, when shown, the opening hours were checked against the business's own listing or website. It is not an endorsement, a quality rating or a license check.",
    sendHeading: "What to send",
    sendList: [
      "Business name and full address.",
      "Phone number and website, or a link to your Google Maps listing.",
      "Your name and your role at the business.",
      "Optional: photos and the services you offer.",
    ],
    notListed: "Not listed yet? Send the same details and we will review adding your shop.",
    button: "Email us to claim",
    mailSubject: "Claim my business",
    mailBody: "Business name:\nAddress:\nPhone:\nWebsite or Google Maps link:\nYour name and role:\n",
  },
  es: {
    title: "Reclama tu negocio",
    intro:
      "¿Eres dueño o administras un taller que aparece aquí? Reclámalo para corregir tus datos, añadir fotos y pedir la insignia de Verificado.",
    benefitsHeading: "Qué puedes hacer al reclamarlo",
    benefits: [
      "Corregir el nombre, la dirección, el teléfono, el sitio web y el horario.",
      "Añadir fotos de tu taller.",
      "Elegir los servicios que describen tu negocio.",
      "Pedir la insignia de Verificado.",
    ],
    stepsHeading: "Cómo funciona",
    steps: [
      "Abre tu anuncio y usa el botón Reclamar este anuncio, o escríbenos por correo.",
      "Dinos el nombre del negocio, la dirección, tu teléfono y un enlace a tu ficha de Google Maps o a tu sitio web.",
      "Revisamos lo que envíes y actualizamos el anuncio.",
      "Cuando los datos coinciden con tu ficha pública o tu sitio web, el anuncio se marca como Verificado.",
    ],
    verifiedHeading: "Qué significa Verificado",
    verifiedText:
      "La insignia de Verificado significa que la dirección, el teléfono y, cuando se muestra, el horario se compararon con la ficha o el sitio web del propio negocio. No es un aval, una calificación de calidad ni una comprobación de licencia.",
    sendHeading: "Qué enviar",
    sendList: [
      "Nombre del negocio y dirección completa.",
      "Teléfono y sitio web, o un enlace a tu ficha de Google Maps.",
      "Tu nombre y tu cargo en el negocio.",
      "Opcional: fotos y los servicios que ofreces.",
    ],
    notListed: "¿Aún no apareces? Envía los mismos datos y revisaremos añadir tu taller.",
    button: "Escríbenos para reclamar",
    mailSubject: "Reclamar mi negocio",
    mailBody: "Nombre del negocio:\nDirección:\nTeléfono:\nSitio web o enlace de Google Maps:\nTu nombre y cargo:\n",
  },
  pt: {
    title: "Reivindique seu negócio",
    intro:
      "É dono ou administra uma oficina que aparece aqui? Reivindique para corrigir seus dados, adicionar fotos e pedir o selo de Verificado.",
    benefitsHeading: "O que você pode fazer ao reivindicar",
    benefits: [
      "Corrigir nome, endereço, telefone, site e horário de funcionamento.",
      "Adicionar fotos da sua oficina.",
      "Escolher os serviços que descrevem o seu negócio.",
      "Pedir o selo de Verificado.",
    ],
    stepsHeading: "Como funciona",
    steps: [
      "Abra o seu anúncio e use o botão Reivindicar este anúncio, ou escreva para nós por e-mail.",
      "Informe o nome do negócio, o endereço, o seu telefone e um link para a sua ficha do Google Maps ou para o seu site.",
      "Analisamos o que você enviar e atualizamos o anúncio.",
      "Quando os dados batem com a sua ficha pública ou com o seu site, o anúncio é marcado como Verificado.",
    ],
    verifiedHeading: "O que significa Verificado",
    verifiedText:
      "O selo de Verificado significa que o endereço, o telefone e, quando exibido, o horário foram conferidos com a ficha ou o site do próprio negócio. Não é um aval, uma nota de qualidade nem uma checagem de licença.",
    sendHeading: "O que enviar",
    sendList: [
      "Nome do negócio e endereço completo.",
      "Telefone e site, ou um link para a sua ficha do Google Maps.",
      "Seu nome e o seu cargo no negócio.",
      "Opcional: fotos e os serviços que você oferece.",
    ],
    notListed: "Ainda não está na lista? Envie os mesmos dados e vamos analisar a inclusão da sua oficina.",
    button: "Escreva para reivindicar",
    mailSubject: "Reivindicar meu negócio",
    mailBody: "Nome do negócio:\nEndereço:\nTelefone:\nSite ou link do Google Maps:\nSeu nome e cargo:\n",
  },
};

export const mediaKit: Record<Lang, MediaKit> = {
  en: {
    title: "Advertise on this platform",
    intro: "Reach drivers in Orlando and Kissimmee who are looking for a shop, tires, brakes, A/C or glass work.",
    aboutHeading: "About the platform",
    about: [
      "An online directory of auto services in Central Florida, in English, Spanish and Portuguese. Dealerships and parts are planned next.",
      "Today it covers Kissimmee / US-192, South Hiawassee Road, St. Cloud and Winter Park, with a blog that answers common car questions in plain language.",
    ],
    audienceHeading: "Who sees your ad",
    audience: [
      "Drivers searching for a mechanic, tires, an oil change, A/C, brakes, glass and similar services.",
      "Readers of the car Q&A blog, who arrive with a specific car problem.",
      "Speakers of English, Spanish and Portuguese in the Orlando and Kissimmee area.",
    ],
    trafficNote:
      "Traffic figures: the platform has not published audience numbers yet. This kit makes no traffic or performance promises; measured figures will be shared once analytics are in place.",
    formatsHeading: "Ad formats and where they appear",
    colPage: "Page",
    colFormats: "Formats (width × height, px)",
    placements: [
      { page: "Home", formats: "970×90 (desktop), 320×100 (mobile), 300×250" },
      { page: "Category and area lists", formats: "300×250, 300×600 (desktop, sticky), 320×50 after every 2 listings" },
      { page: "Listing pages", formats: "336×280, 300×250, 160×600 (desktop, sticky)" },
      { page: "Blog index and articles", formats: "300×250" },
      { page: "Details card", formats: "320×50" },
      { page: "Every page, before the footer", formats: "728×90 (desktop), 320×50 (mobile)" },
    ],
    formatsNote:
      "All ads are labeled Advertisement. The boxes are reserved at the standard Google AdSense sizes and are placeholders for now; direct sponsorships can use the same boxes.",
    optionsHeading: "Ways to advertise",
    options: [
      "Display ads in the formats above.",
      "Direct sponsorship of a category or area page (for example, Tires in Kissimmee), on request.",
    ],
    ratesNote: "Rates are quoted on request.",
    guidelinesHeading: "Ad guidelines",
    guidelines: [
      "Ads are always labeled Advertisement and kept visually separate from listings.",
      "Ads must be truthful and related to cars, driving or local services.",
      "Paid placement never changes a listing's Verified status.",
    ],
    button: "Request rates and availability",
    mailSubject: "Advertising inquiry",
    mailBody: "Company:\nContact name:\nPhone:\nFormat or page you are interested in:\nDates:\n",
  },
  es: {
    title: "Anuncia en esta plataforma",
    intro:
      "Llega a conductores de Orlando y Kissimmee que buscan un taller, llantas, frenos, aire acondicionado o vidrios.",
    aboutHeading: "Sobre la plataforma",
    about: [
      "Un directorio en línea de servicios automotrices en el centro de Florida, en inglés, español y portugués. Concesionarios y repuestos están previstos como siguiente paso.",
      "Hoy cubre Kissimmee / US-192, South Hiawassee Road, St. Cloud y Winter Park, con un blog que responde dudas comunes del auto en lenguaje sencillo.",
    ],
    audienceHeading: "Quién ve tu anuncio",
    audience: [
      "Conductores que buscan mecánico, llantas, cambio de aceite, aire acondicionado, frenos, vidrios y servicios similares.",
      "Lectores del blog de preguntas sobre autos, que llegan con un problema concreto.",
      "Hablantes de inglés, español y portugués en el área de Orlando y Kissimmee.",
    ],
    trafficNote:
      "Cifras de tráfico: la plataforma aún no ha publicado datos de audiencia. Este kit no promete tráfico ni resultados; compartiremos cifras medidas cuando haya analítica.",
    formatsHeading: "Formatos de anuncio y dónde aparecen",
    colPage: "Página",
    colFormats: "Formatos (ancho × alto, px)",
    placements: [
      { page: "Inicio", formats: "970×90 (escritorio), 320×100 (móvil), 300×250" },
      { page: "Listas por categoría y zona", formats: "300×250, 300×600 (escritorio, fijo), 320×50 después de cada 2 anuncios" },
      { page: "Páginas de anuncio", formats: "336×280, 300×250, 160×600 (escritorio, fijo)" },
      { page: "Índice del blog y artículos", formats: "300×250" },
      { page: "Ficha de detalles", formats: "320×50" },
      { page: "Todas las páginas, antes del pie", formats: "728×90 (escritorio), 320×50 (móvil)" },
    ],
    formatsNote:
      "Todos los anuncios llevan la etiqueta Publicidad. Los espacios están reservados en los tamaños estándar de Google AdSense y por ahora son marcadores; los patrocinios directos pueden usar los mismos espacios.",
    optionsHeading: "Formas de anunciar",
    options: [
      "Anuncios gráficos en los formatos de arriba.",
      "Patrocinio directo de una página de categoría o zona (por ejemplo, Llantas en Kissimmee), a pedido.",
    ],
    ratesNote: "Las tarifas se informan a pedido.",
    guidelinesHeading: "Normas de anuncios",
    guidelines: [
      "Los anuncios siempre llevan la etiqueta Publicidad y se mantienen visualmente separados de los anuncios del directorio.",
      "Deben ser veraces y estar relacionados con autos, conducción o servicios locales.",
      "La colocación pagada nunca cambia el estado de Verificado de un anuncio.",
    ],
    button: "Pedir tarifas y disponibilidad",
    mailSubject: "Consulta de publicidad",
    mailBody: "Empresa:\nNombre de contacto:\nTeléfono:\nFormato o página que te interesa:\nFechas:\n",
  },
  pt: {
    title: "Anuncie nesta plataforma",
    intro:
      "Alcance motoristas de Orlando e Kissimmee que procuram oficina, pneus, freios, ar-condicionado ou vidros.",
    aboutHeading: "Sobre a plataforma",
    about: [
      "Um diretório online de serviços automotivos no centro da Flórida, em inglês, espanhol e português. Concessionárias e peças estão previstas como próximo passo.",
      "Hoje cobre Kissimmee / US-192, South Hiawassee Road, St. Cloud e Winter Park, com um blog que responde dúvidas comuns sobre carros em linguagem simples.",
    ],
    audienceHeading: "Quem vê o seu anúncio",
    audience: [
      "Motoristas que procuram mecânico, pneus, troca de óleo, ar-condicionado, freios, vidros e serviços parecidos.",
      "Leitores do blog de dúvidas sobre carros, que chegam com um problema específico.",
      "Falantes de inglês, espanhol e português na região de Orlando e Kissimmee.",
    ],
    trafficNote:
      "Números de tráfego: a plataforma ainda não publicou dados de audiência. Este kit não promete tráfego nem desempenho; números medidos serão divulgados quando houver analytics.",
    formatsHeading: "Formatos de anúncio e onde aparecem",
    colPage: "Página",
    colFormats: "Formatos (largura × altura, px)",
    placements: [
      { page: "Início", formats: "970×90 (desktop), 320×100 (celular), 300×250" },
      { page: "Listas por categoria e área", formats: "300×250, 300×600 (desktop, fixo), 320×50 a cada 2 anúncios" },
      { page: "Páginas de anúncio", formats: "336×280, 300×250, 160×600 (desktop, fixo)" },
      { page: "Índice do blog e artigos", formats: "300×250" },
      { page: "Card de detalhes", formats: "320×50" },
      { page: "Todas as páginas, antes do rodapé", formats: "728×90 (desktop), 320×50 (celular)" },
    ],
    formatsNote:
      "Todos os anúncios levam o rótulo Publicidade. Os espaços estão reservados nos tamanhos padrão do Google AdSense e, por enquanto, são marcadores; patrocínios diretos podem usar os mesmos espaços.",
    optionsHeading: "Formas de anunciar",
    options: [
      "Anúncios gráficos nos formatos acima.",
      "Patrocínio direto de uma página de categoria ou área (por exemplo, Pneus em Kissimmee), sob consulta.",
    ],
    ratesNote: "Os valores são informados sob consulta.",
    guidelinesHeading: "Regras para anúncios",
    guidelines: [
      "Os anúncios sempre levam o rótulo Publicidade e ficam visualmente separados dos anúncios do diretório.",
      "Devem ser verdadeiros e ter relação com carros, direção ou serviços locais.",
      "Posição paga nunca muda o status de Verificado de um anúncio.",
    ],
    button: "Pedir valores e disponibilidade",
    mailSubject: "Contato sobre publicidade",
    mailBody: "Empresa:\nNome do contato:\nTelefone:\nFormato ou página de interesse:\nDatas:\n",
  },
};
