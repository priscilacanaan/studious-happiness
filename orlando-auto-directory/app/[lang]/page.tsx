import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AdSlot from "@/components/AdSlot";
import RoadHero from "@/components/RoadHero";
import SearchBox, { type SearchItem } from "@/components/SearchBox";
import { businesses } from "@/data/businesses";
import { cardLabels, toCardData } from "@/lib/card";
import { activeCategories, allAreas, getArea, getCategory, listingsFor } from "@/lib/directory";
import { dict, isLang, langs, statusLabel } from "@/lib/i18n";

export const dynamicParams = false;

export function generateStaticParams() {
  return langs.map((lang) => ({ lang }));
}

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return {
    title: dict[lang].homeTitle,
    alternates: {
      canonical: `/${lang}`,
      languages: Object.fromEntries(langs.map((l) => [l, `/${l}`])),
    },
  };
}

export default async function HomePage({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = dict[lang];

  const categories = activeCategories();
  const areas = allAreas();

  const items: SearchItem[] = businesses
    .filter((b) => !b.sample)
    .map((b) => {
      const areaSlugs = [...new Set(b.locations.map((l) => l.areaSlug))];
      return {
        slug: b.slug,
        name: b.name,
        categorySlugs: b.categorySlugs,
        categoryNames: b.categorySlugs.map((s) => getCategory(s)?.name[lang] ?? s),
        areaSlugs,
        areaNames: areaSlugs.map((s) => getArea(s)?.name[lang] ?? s),
        address: b.locations.map((l) => l.address).join(" "),
        statusLabel: statusLabel(b.status, d),
        card: toCardData(b, lang, d),
      };
    });

  return (
    <main>
      <section className="hero">
        <RoadHero className="hero-art" />
        <div className="hero-inner">
          <span className="eyebrow">{d.eyebrow}</span>
          <h1>{d.heroTitle}</h1>
          <p className="hero-sub">{d.heroSubtitle}</p>
          <SearchBox
            lang={lang}
            items={items}
            categories={categories.map((c) => ({ slug: c.slug, name: c.name[lang] }))}
            areas={areas.map((a) => ({ slug: a.slug, name: a.name[lang] }))}
            labels={{
              placeholder: d.searchPlaceholder,
              label: d.searchLabel,
              allServices: d.allServices,
              allAreas: d.allAreas,
              noResults: d.noResults,
              viewAll: d.viewAll,
            }}
            cardLabels={cardLabels(d)}
            countLabels={[
              d.resultsCount(1).replace(/^1\s*/, ""),
              d.resultsCount(2).replace(/^2\s*/, ""),
            ]}
          />
        </div>
      </section>

      <AdSlot format="large-leaderboard" show="desktop" label={d.adLabel} />
      <AdSlot format="large-mobile-banner" show="mobile" label={d.adLabel} />

      <section className="container">
        <h2>{d.browseByArea}</h2>
        <div className="area-grid">
          {areas.map((a) => {
            const counts = categories
              .map((c) => ({ c, n: listingsFor(c.slug, a.slug).length }))
              .filter((x) => x.n > 0);
            const total = items.filter((it) => it.areaSlugs.includes(a.slug)).length;
            return (
              <article key={a.slug} className="area-card">
                <h3>{a.name[lang]}</h3>
                <p className="muted">{d.countyOf(a.county)}</p>
                <p className="area-count">
                  {total}{" "}
                  <span className="muted">{total === 1 ? d.listingOne : d.listingMany}</span>
                </p>
                <div className="chips">
                  {counts.map(({ c, n }) => (
                    <Link key={c.slug} href={`/${lang}/${c.slug}/${a.slug}`} className="chip">
                      {c.name[lang]} <b>{n}</b>
                    </Link>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <AdSlot format="medium-rectangle" label={d.adLabel} />
    </main>
  );
}
