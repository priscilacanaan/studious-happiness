import { areas } from "@/data/areas";
import { businesses } from "@/data/businesses";
import { categories } from "@/data/categories";
import type { Area, Business, Category } from "@/lib/types";

/** A category+area page is only indexed with at least this many real listings. */
export const MIN_LISTINGS_TO_INDEX = 5;

// Where "Claim this listing" requests go. Placeholder until the real address is set.
export const claimEmail = "claims@example.com";
// Where advertising inquiries go. Placeholder until the real address is set.
export const adsEmail = "ads@example.com";

export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const activeCategories = (): Category[] => categories.filter((c) => c.phase === 1);

export const allAreas = (): Area[] => areas;

export const getCategory = (slug: string) => categories.find((c) => c.slug === slug);

export const getArea = (slug: string) => areas.find((a) => a.slug === slug);

export const getBusiness = (slug: string) => businesses.find((b) => b.slug === slug);

/** All listings of a category in an area, samples included (for display). */
export function listingsFor(categorySlug: string, areaSlug: string): Business[] {
  return businesses.filter(
    (b) =>
      b.categorySlugs.includes(categorySlug) &&
      b.locations.some((l) => l.areaSlug === areaSlug),
  );
}

/** Counts real listings only: samples never count toward indexing. */
export function isIndexable(categorySlug: string, areaSlug: string): boolean {
  const real = listingsFor(categorySlug, areaSlug).filter((b) => !b.sample);
  return real.length >= MIN_LISTINGS_TO_INDEX;
}
