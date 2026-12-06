import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AdSlot from "@/components/AdSlot";
import { businesses } from "@/data/businesses";
import { claimEmail, getArea, getBusiness, getCategory, siteUrl } from "@/lib/directory";
import { dict, isLang, langs, statusClass, statusLabel } from "@/lib/i18n";

export const dynamicParams = false;

export function generateStaticParams() {
  return langs.flatMap((lang) => businesses.map((b) => ({ lang, slug: b.slug })));
}

type Props = { params: Promise<{ lang: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  const business = getBusiness(slug);
  if (!isLang(lang) || !business) return {};

  return {
    title: business.name,
    robots: business.sample ? { index: false, follow: false } : undefined,
    alternates: {
      canonical: `/${lang}/listing/${slug}`,
      languages: Object.fromEntries(langs.map((l) => [l, `/${l}/listing/${slug}`])),
    },
  };
}

const withScheme = (url: string) => (/^https?:\/\//.test(url) ? url : `https://${url}`);

export default async function ListingPage({ params }: Props) {
  const { lang, slug } = await params;
  const business = getBusiness(slug);
  if (!isLang(lang) || !business) notFound();
  const d = dict[lang];

  const categoryNames = business.categorySlugs
    .map((s) => getCategory(s)?.name[lang])
    .filter(Boolean);
  const firstCategory = getCategory(business.categorySlugs[0] ?? "");

  // Structured data: one entity per location, as in schema.org.
  const jsonLd = business.locations.map((l) => ({
    "@context": "https://schema.org",
    "@type": "AutomotiveBusiness",
    name: business.name,
    url: `${siteUrl}/${lang}/listing/${business.slug}`,
    ...(l.phone ? { telephone: l.phone } : {}),
    ...(l.website ? { sameAs: withScheme(l.website) } : {}),
    address: {
      "@type": "PostalAddress",
      ...(l.address ? { streetAddress: l.address } : {}),
      addressRegion: "FL",
      addressCountry: "US",
    },
  }));

  return (
    <main className="container">
      <div className="layout-2col">
        <article>
          <p className="crumbs">
            <Link href={`/${lang}`}>{d.home}</Link>
            {firstCategory && (
              <>
                {" › "}
                <Link href={`/${lang}/${firstCategory.slug}/${business.locations[0].areaSlug}`}>
                  {firstCategory.name[lang]}
                </Link>
              </>
            )}
          </p>

          {business.photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              className="listing-photo"
              src={business.photo.src}
              alt={business.photo.alt}
              width={business.photo.width}
              height={business.photo.height}
            />
          )}

          <h1>{business.name}</h1>
          <p>
            <span className={statusClass(business.status)}>{statusLabel(business.status, d)}</span>
          </p>

          {business.sample && <p className="notice">{d.sampleNotice}</p>}

          <div className="chips">
            {categoryNames.map((n) => (
              <span key={n} className="chip">
                {n}
              </span>
            ))}
            {business.lgbtqFriendly && <span className="chip chip-pride">🏳️‍🌈 {d.lgbtqFriendly}</span>}
          </div>

          <section className="claim-box">
            <h2>{d.claimHeading}</h2>
            <p className="muted">{d.claimText}</p>
            <a
              className="btn btn-ghost"
              href={`mailto:${claimEmail}?subject=${encodeURIComponent(`Claim listing: ${business.name} (${slug})`)}`}
            >
              {d.claimButton}
            </a>{" "}
            <Link href={`/${lang}/claim`}>{d.navClaim} →</Link>
          </section>

          <h2>{d.locationsHeading}</h2>
          <ul className="card-list">
            {business.locations.map((l, i) => (
              <li key={i}>
                <div>
                  <strong>{l.address || d.addressMissing}</strong>
                </div>
                <div className="muted">
                  {getArea(l.areaSlug)?.name[lang] ?? l.areaSlug}
                  {l.phone ? ` · ${l.phone}` : ""}
                  {l.hours ? ` · ${l.hours}` : ""}
                </div>
                {l.website && (
                  <div>
                    <a href={withScheme(l.website)} rel="nofollow noopener">
                      {l.website}
                    </a>
                  </div>
                )}
              </li>
            ))}
          </ul>

          <AdSlot format="large-rectangle" label={d.adLabel} />

          <h2>{d.certificationsHeading}</h2>
          {business.certifications.length === 0 ? (
            <p className="muted">{d.noCertifications}</p>
          ) : (
            <ul>
              {business.certifications.map((c, i) => (
                <li key={i}>
                  {c.type} · {c.reference} · {c.verifiedAt}
                </li>
              ))}
            </ul>
          )}

          <p className="muted">
            {d.sourceLabel}: {business.source}
          </p>

          {jsonLd.map((obj, i) => (
            <script
              key={i}
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify(obj) }}
            />
          ))}
        </article>

        <aside className="sidebar">
          <AdSlot format="medium-rectangle" label={d.adLabel} />
          <AdSlot format="skyscraper" show="desktop" sticky label={d.adLabel} />
        </aside>
      </div>
    </main>
  );
}
