import { areas } from "@/data/areas";
import { businesses } from "@/data/businesses";
import { categories } from "@/data/categories";
import type { Area, Business, Category } from "@/lib/types";

/** Página categoria+bairro só é indexada com pelo menos este número de listagens reais. */
export const MIN_LISTINGS_TO_INDEX = 5;

export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const activeCategories = (): Category[] => categories.filter((c) => c.phase === 1);

export const allAreas = (): Area[] => areas;

export const getCategory = (slug: string) => categories.find((c) => c.slug === slug);

export const getArea = (slug: string) => areas.find((a) => a.slug === slug);

export const getBusiness = (slug: string) => businesses.find((b) => b.slug === slug);

/** Todas as listagens de uma categoria em um bairro, incluindo exemplos (para exibição). */
export function listingsFor(categorySlug: string, areaSlug: string): Business[] {
  return businesses.filter(
    (b) =>
      b.categorySlugs.includes(categorySlug) &&
      b.locations.some((l) => l.areaSlug === areaSlug),
  );
}

/** Conta só listagens reais: exemplos nunca contam para indexação. */
export function isIndexable(categorySlug: string, areaSlug: string): boolean {
  const real = listingsFor(categorySlug, areaSlug).filter((b) => !b.sample);
  return real.length >= MIN_LISTINGS_TO_INDEX;
}
