export type Lang = "en" | "es" | "pt";
export type Localized = Record<Lang, string>;

export type Vertical = "services" | "sales" | "parts";

/** Phase 1 = MVP (services). Phase 2 = sales and parts. */
export type Phase = 1 | 2;

export interface Category {
  slug: string;
  name: Localized;
  vertical: Vertical;
  phase: Phase;
  intro: Localized;
}

export interface Area {
  slug: string;
  name: Localized;
  county: string;
  /** Internal note: why the area was chosen and what still needs validating. */
  note: string;
  /** Approximate center and radius, used to assign imported listings to an area. */
  center: { lat: number; lng: number };
  radiusKm: number;
}

export interface Location {
  /** Empty when the source has no address; the UI shows a translated placeholder. */
  address: string;
  areaSlug: string;
  phone?: string;
  website?: string;
  hours?: string;
}

export interface Certification {
  type: "ASE" | "state-license";
  reference: string;
  verifiedAt: string;
}

export interface Photo {
  /** Path under /public, e.g. /photos/shop.webp */
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface Business {
  slug: string;
  name: string;
  status: "draft" | "verified" | "claimed";
  /** Sample data is never indexed and never listed in the sitemap. */
  sample: boolean;
  categorySlugs: string[];
  certifications: Certification[];
  /** One business can have several locations (one per address). */
  locations: Location[];
  source: string;
  photo?: Photo;
  /** Shown as a tag when the business's own listing says it is LGBTQ+ friendly. */
  lgbtqFriendly?: boolean;
}
