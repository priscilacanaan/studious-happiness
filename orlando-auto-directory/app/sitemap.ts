import type { MetadataRoute } from "next";
import { businesses } from "@/data/businesses";
import { activeCategories, allAreas, isIndexable, siteUrl } from "@/lib/directory";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const urls: string[] = [siteUrl];

  // Só páginas categoria+bairro que atingem o mínimo de listagens reais.
  for (const c of activeCategories()) {
    for (const a of allAreas()) {
      if (isIndexable(c.slug, a.slug)) urls.push(`${siteUrl}/${c.slug}/${a.slug}`);
    }
  }

  // Exemplos nunca entram no sitemap.
  for (const b of businesses) {
    if (!b.sample) urls.push(`${siteUrl}/listagem/${b.slug}`);
  }

  return urls.map((url) => ({ url, lastModified }));
}
