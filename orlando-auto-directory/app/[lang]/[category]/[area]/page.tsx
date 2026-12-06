import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import AdSlot from "@/components/AdSlot";
import CardLink from "@/components/CardLink";
import {
  activeCategories,
  allAreas,
  getArea,
  getCategory,
  isIndexable,
  listingsFor,
} from "@/lib/directory";
import { cardLabels, toCardData } from "@/lib/card";
import { dict, isLang, langs, statusClass, statusLabel } from "@/lib/i18n";

// Only known combinations are generated; any other URL is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return langs.flatMap((lang) =>
    activeCategories().flatMap((c) =>
      allAreas().map((a) => ({ lang, category: c.slug, area: a.slug })),
    ),
  );
}

type Props = { params: Promise<{ lang: string; category: string; area: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, category, area } = await params;
  const cat = getCategory(category);
  const ar = getArea(area);
  if (!isLang(lang) || !cat || !ar) return {};
  const d = dict[lang];

  return {
    title: `${cat.name[lang]} ${d.inWord} ${ar.name[lang]}`,
    description: d.metaDescription(cat.name[lang], ar.name[lang]),
    robots: isIndexable(category, area) ? undefined : { index: false, follow: true },
    alternates: {
      canonical: `/${lang}/${category}/${area}`,
      languages: Object.fromEntries(langs.map((l) => [l, `/${l}/${category}/${area}`])),
    },
  };
}

export default async function CategoryAreaPage({ params }: Props) {
  const { lang, category, area } = await params;
  const cat = getCategory(category);
  const ar = getArea(area);
  if (!isLang(lang) || !cat || !ar) notFound();
  const d = dict[lang];

  const items = listingsFor(category, area);

  return (
    <main className="container">
      <div className="layout-2col">
        <div>
          <p className="crumbs">
            <Link href={`/${lang}`}>{d.home}</Link> › {cat.name[lang]} › {ar.name[lang]}
          </p>
          <h1>
            {cat.name[lang]} {d.inWord} {ar.name[lang]}
          </h1>
          <p>{cat.intro[lang]}</p>

          {items.length === 0 ? (
            <p className="muted">{d.noListings}</p>
          ) : (
            <ul className="card-list">
              {items.map((b, i) => (
                <Fragment key={b.slug}>
                <li className={b.photo ? "has-photo" : undefined}>
                  {b.photo && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="thumb" src={b.photo.src} alt={b.photo.alt} width={96} height={64} loading="lazy" />
                  )}
                  <div>
                  <div className="row">
                    <CardLink lang={lang} data={toCardData(b, lang, d)} labels={cardLabels(d)}>
                      <strong>{b.name}</strong>
                    </CardLink>
                    <span className={statusClass(b.status)}>{statusLabel(b.status, d)}</span>
                    {b.lgbtqFriendly && <span className="badge badge-pride">🏳️‍🌈 {d.lgbtqFriendly}</span>}
                  </div>
                  <div className="muted">
                    {b.locations
                      .filter((l) => l.areaSlug === area)
                      .map((l) => l.address || d.addressMissing)
                      .join(" · ")}
                  </div>
                  </div>
                </li>
                {/* One 320x50 ad after every 2 listings (not after the last one). */}
                {(i + 1) % 2 === 0 && i < items.length - 1 && (
                  <li className="ad-item">
                    <AdSlot format="mobile-banner" label={d.adLabel} />
                  </li>
                )}
                </Fragment>
              ))}
            </ul>
          )}
        </div>

        {/* Sidebar ads only when the page has real content to sit next to. */}
        {items.length > 0 && (
          <aside className="sidebar">
            <AdSlot format="medium-rectangle" label={d.adLabel} />
            <AdSlot format="half-page" show="desktop" sticky label={d.adLabel} />
          </aside>
        )}
      </div>
    </main>
  );
}
