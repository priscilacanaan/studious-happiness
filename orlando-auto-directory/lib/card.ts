import type { CardData, CardLabels } from "@/components/BusinessModal";
import { getArea, getCategory } from "@/lib/directory";
import { statusClass, statusLabel, type Dict } from "@/lib/i18n";
import type { Business, Lang } from "@/lib/types";

export function toCardData(b: Business, lang: Lang, d: Dict): CardData {
  return {
    slug: b.slug,
    name: b.name,
    badgeClass: statusClass(b.status),
    statusLabel: statusLabel(b.status, d),
    categoryNames: b.categorySlugs.map((s) => getCategory(s)?.name[lang] ?? s),
    locations: b.locations.map((l) => ({
      address: l.address,
      areaName: getArea(l.areaSlug)?.name[lang] ?? l.areaSlug,
      phone: l.phone,
      hours: l.hours,
      website: l.website,
    })),
    source: b.source,
    photo: b.photo,
    lgbtqFriendly: b.lgbtqFriendly,
  };
}

export const cardLabels = (d: Dict): CardLabels => ({
  close: d.cardClose,
  phone: d.cardPhone,
  hours: d.cardHours,
  website: d.cardWebsite,
  directions: d.cardDirections,
  openPage: d.cardOpenPage,
  addressMissing: d.addressMissing,
  sourceLabel: d.sourceLabel,
  locationsHeading: d.locationsHeading,
  adLabel: d.adLabel,
  lgbtqLabel: d.lgbtqFriendly,
});
