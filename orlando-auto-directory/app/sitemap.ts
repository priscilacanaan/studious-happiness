import type { MetadataRoute } from "next";
import { businesses } from "@/data/businesses";
import { activeCategories, allAreas, isIndexable, siteUrl } from "@/lib/directory";
import { articles } from "@/data/articles";
import { langs } from "@/lib/i18n";

type Entry = MetadataRoute.Sitemap[number];

// One entry per language, each pointing to its translations (hreflang).
function entry(path: string): Entry[] {
  const languages = Object.fromEntries(langs.map((l) => [l, `${siteUrl}/${l}${path}`]));
  return langs.map((l) => ({
    url: `${siteUrl}/${l}${path}`,
    lastModified: new Date(),
    alternates: { languages },
  }));
}

export default function sitemap(): MetadataRoute.Sitemap {
  const out: Entry[] = [...entry("")];

  // Only category+area pages that reach the minimum number of real listings.
  for (const c of activeCategories()) {
    for (const a of allAreas()) {
      if (isIndexable(c.slug, a.slug)) out.push(...entry(`/${c.slug}/${a.slug}`));
    }
  }

  // Samples never enter the sitemap.
  for (const b of businesses) {
    if (!b.sample) out.push(...entry(`/listing/${b.slug}`));
  }

  // Claim page and advertising media kit.
  out.push(...entry("/claim"), ...entry("/advertise"));

  // Blog index and Q&A articles.
  out.push(...entry("/blog"));
  for (const a of articles) out.push(...entry(`/blog/${a.slug}`));

  return out;
}
