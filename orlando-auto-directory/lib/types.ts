export type Vertical = "servicos" | "vendas" | "pecas";

/** Fase 1 = MVP (serviços). Fase 2 = vendas e peças. */
export type Phase = 1 | 2;

export interface Category {
  slug: string;
  name: string;
  vertical: Vertical;
  phase: Phase;
  intro: string;
}

export interface Area {
  slug: string;
  name: string;
  county: string;
  /** Por que a área foi escolhida e o que ainda precisa ser validado. */
  note: string;
  /** Centro e raio aproximados, usados para atribuir listagens importadas a um bairro. */
  center: { lat: number; lng: number };
  radiusKm: number;
}

export interface Location {
  address: string;
  areaSlug: string;
  phone?: string;
  website?: string;
  hours?: string;
}

export interface Certification {
  type: "ASE" | "licenca-estadual";
  reference: string;
  verifiedAt: string;
}

export interface Business {
  slug: string;
  name: string;
  status: "rascunho" | "verificado" | "reivindicado";
  /** Dados de exemplo nunca são indexados nem entram no sitemap. */
  sample: boolean;
  categorySlugs: string[];
  certifications: Certification[];
  /** Uma empresa pode ter várias unidades (uma por endereço). */
  locations: Location[];
  source: string;
}
