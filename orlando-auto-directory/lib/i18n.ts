import type { Business, Lang } from "@/lib/types";

export const langs: Lang[] = ["en", "es", "pt"];
export const defaultLang: Lang = "en";

export const langLabels: Record<Lang, { short: string; full: string }> = {
  en: { short: "EN", full: "English" },
  es: { short: "ES", full: "Español" },
  pt: { short: "PT", full: "Português" },
};

export const isLang = (value: string): value is Lang => (langs as string[]).includes(value);

export interface Dict {
  siteName: string;
  siteDescription: string;
  home: string;
  eyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  homeTitle: string;
  searchPlaceholder: string;
  searchLabel: string;
  allServices: string;
  allAreas: string;
  resultsCount: (n: number) => string;
  noResults: string;
  viewAll: string;
  browseByArea: string;
  countyOf: (county: string) => string;
  listingOne: string;
  listingMany: string;
  inWord: string;
  statusDraft: string;
  statusVerified: string;
  statusClaimed: string;
  underConstruction: (min: number) => string;
  noListings: string;
  servicesLabel: string;
  locationsHeading: string;
  certificationsHeading: string;
  noCertifications: string;
  sourceLabel: string;
  addressMissing: string;
  sampleNotice: string;
  adLabel: string;
  cardClose: string;
  cardPhone: string;
  cardHours: string;
  cardWebsite: string;
  cardDirections: string;
  cardOpenPage: string;
  footer: string;
  attribution: string;
  metaDescription: (category: string, area: string) => string;
}

export const dict: Record<Lang, Dict> = {
  en: {
    siteName: "Orlando Auto Directory",
    siteDescription:
      "Auto repair and car care services in the Orlando area, focused on Kissimmee and MetroWest.",
    home: "Home",
    eyebrow: "Orlando · Kissimmee · MetroWest",
    heroTitle: "Find the right auto shop in Orlando",
    heroSubtitle:
      "Search repair shops, tire stores and car care services in Kissimmee and across the Orlando area.",
    homeTitle: "Auto services in Orlando",
    searchPlaceholder: "Search by shop, service or area…",
    searchLabel: "Search shops",
    allServices: "All services",
    allAreas: "All areas",
    resultsCount: (n) => `${n} ${n === 1 ? "result" : "results"}`,
    noResults: "No shops match your search.",
    viewAll: "See the full list for this service and area",
    browseByArea: "Browse by area",
    countyOf: (c) => `${c} County`,
    listingOne: "listing",
    listingMany: "listings",
    inWord: "in",
    statusDraft: "Unverified",
    statusVerified: "Verified",
    statusClaimed: "Claimed",
    underConstruction: (min) =>
      `Page under construction: there are not yet ${min} listings for this combination, so search engines are asked not to index it.`,
    noListings: "No listings yet.",
    servicesLabel: "Services",
    locationsHeading: "Locations",
    certificationsHeading: "Certifications and verification",
    noCertifications: "No verified certifications.",
    sourceLabel: "Data source",
    addressMissing: "Address not listed on OpenStreetMap",
    sampleNotice: "Sample data. This business does not exist and must not be published.",
    adLabel: "Advertisement",
    cardClose: "Close",
    cardPhone: "Phone",
    cardHours: "Hours",
    cardWebsite: "Website",
    cardDirections: "Get directions",
    cardOpenPage: "Open full page",
    attribution: "Business data © OpenStreetMap contributors (ODbL).",
    footer: "Information may be out of date. Confirm hours and prices directly with the business.",
    metaDescription: (c, a) => `${c} in ${a}, Florida: shops and listings in the Orlando area.`,
  },
  es: {
    siteName: "Directorio Auto Orlando",
    siteDescription:
      "Talleres y servicios automotrices en el área de Orlando, con enfoque en Kissimmee y MetroWest.",
    home: "Inicio",
    eyebrow: "Orlando · Kissimmee · MetroWest",
    heroTitle: "Encuentra el taller adecuado en Orlando",
    heroSubtitle:
      "Busca talleres, tiendas de llantas y servicios para tu auto en Kissimmee y en toda el área de Orlando.",
    homeTitle: "Servicios automotrices en Orlando",
    searchPlaceholder: "Busca por taller, servicio o zona…",
    searchLabel: "Buscar talleres",
    allServices: "Todos los servicios",
    allAreas: "Todas las zonas",
    resultsCount: (n) => `${n} ${n === 1 ? "resultado" : "resultados"}`,
    noResults: "Ningún taller coincide con tu búsqueda.",
    viewAll: "Ver la lista completa de este servicio y zona",
    browseByArea: "Explorar por zona",
    countyOf: (c) => `Condado de ${c}`,
    listingOne: "negocio",
    listingMany: "negocios",
    inWord: "en",
    statusDraft: "Sin verificar",
    statusVerified: "Verificado",
    statusClaimed: "Reclamado",
    underConstruction: (min) =>
      `Página en construcción: aún no hay ${min} negocios para esta combinación, por eso se pide a los buscadores no indexarla.`,
    noListings: "Aún no hay negocios.",
    servicesLabel: "Servicios",
    locationsHeading: "Ubicaciones",
    certificationsHeading: "Certificaciones y verificación",
    noCertifications: "Sin certificaciones verificadas.",
    sourceLabel: "Fuente de los datos",
    addressMissing: "Dirección no disponible en OpenStreetMap",
    sampleNotice: "Datos de ejemplo. Este negocio no existe y no debe publicarse.",
    adLabel: "Publicidad",
    cardClose: "Cerrar",
    cardPhone: "Teléfono",
    cardHours: "Horario",
    cardWebsite: "Sitio web",
    cardDirections: "Cómo llegar",
    cardOpenPage: "Abrir página completa",
    attribution: "Datos de negocios © colaboradores de OpenStreetMap (ODbL).",
    footer:
      "La información puede estar desactualizada. Confirma horarios y precios directamente con el negocio.",
    metaDescription: (c, a) => `${c} en ${a}, Florida: talleres y negocios en el área de Orlando.`,
  },
  pt: {
    siteName: "Diretório Auto Orlando",
    siteDescription:
      "Oficinas e serviços automotivos na região de Orlando, com foco em Kissimmee e MetroWest.",
    home: "Início",
    eyebrow: "Orlando · Kissimmee · MetroWest",
    heroTitle: "Encontre a oficina certa em Orlando",
    heroSubtitle:
      "Busque oficinas, lojas de pneus e serviços para o seu carro em Kissimmee e em toda a região de Orlando.",
    homeTitle: "Serviços automotivos em Orlando",
    searchPlaceholder: "Busque por oficina, serviço ou área…",
    searchLabel: "Buscar oficinas",
    allServices: "Todos os serviços",
    allAreas: "Todas as áreas",
    resultsCount: (n) => `${n} ${n === 1 ? "resultado" : "resultados"}`,
    noResults: "Nenhuma oficina corresponde à sua busca.",
    viewAll: "Ver a lista completa deste serviço e área",
    browseByArea: "Explorar por área",
    countyOf: (c) => `Condado de ${c}`,
    listingOne: "listagem",
    listingMany: "listagens",
    inWord: "em",
    statusDraft: "Não verificado",
    statusVerified: "Verificado",
    statusClaimed: "Reivindicado",
    underConstruction: (min) =>
      `Página em construção: ainda não há ${min} listagens para esta combinação, então pedimos aos buscadores que não a indexem.`,
    noListings: "Nenhuma listagem ainda.",
    servicesLabel: "Serviços",
    locationsHeading: "Unidades",
    certificationsHeading: "Certificações e verificação",
    noCertifications: "Nenhuma certificação verificada.",
    sourceLabel: "Fonte dos dados",
    addressMissing: "Endereço não informado no OpenStreetMap",
    sampleNotice: "Dados de exemplo. Este estabelecimento não existe e não deve ser publicado.",
    adLabel: "Publicidade",
    cardClose: "Fechar",
    cardPhone: "Telefone",
    cardHours: "Horário",
    cardWebsite: "Site",
    cardDirections: "Como chegar",
    cardOpenPage: "Abrir página completa",
    attribution: "Dados dos estabelecimentos © colaboradores do OpenStreetMap (ODbL).",
    footer:
      "As informações podem estar desatualizadas. Confirme horários e preços diretamente com o estabelecimento.",
    metaDescription: (c, a) => `${c} em ${a}, Flórida: oficinas e listagens na região de Orlando.`,
  },
};

export const statusLabel = (status: Business["status"], d: Dict) =>
  status === "verified" ? d.statusVerified : status === "claimed" ? d.statusClaimed : d.statusDraft;

export const statusClass = (status: Business["status"]) =>
  status === "verified" ? "badge badge-ok" : status === "claimed" ? "badge badge-info" : "badge";
