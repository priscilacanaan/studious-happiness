import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { businesses } from "@/data/businesses";
import { getArea, getBusiness, getCategory, siteUrl } from "@/lib/directory";

export const dynamicParams = false;

export function generateStaticParams() {
  return businesses.map((b) => ({ slug: b.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const business = getBusiness(slug);
  if (!business) return {};

  return {
    title: business.name,
    robots: business.sample ? { index: false, follow: false } : undefined,
  };
}

export default async function BusinessPage({ params }: Props) {
  const { slug } = await params;
  const business = getBusiness(slug);
  if (!business) notFound();

  const categoryNames = business.categorySlugs
    .map((s) => getCategory(s)?.name)
    .filter(Boolean);

  // Dados estruturados: uma entidade por unidade, como no schema.org.
  const jsonLd = business.locations.map((l) => ({
    "@context": "https://schema.org",
    "@type": "AutomotiveBusiness",
    name: business.name,
    url: `${siteUrl}/listagem/${business.slug}`,
    ...(l.phone ? { telephone: l.phone } : {}),
    ...(l.website ? { sameAs: l.website } : {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: l.address,
      addressRegion: "FL",
      addressCountry: "US",
    },
  }));

  return (
    <main>
      <p className="crumbs">
        <Link href="/">Início</Link>
        {business.categorySlugs[0] && (
          <>
            {" › "}
            <Link href={`/${business.categorySlugs[0]}/${business.locations[0].areaSlug}`}>
              {getCategory(business.categorySlugs[0])?.name}
            </Link>
          </>
        )}
      </p>

      <h1>{business.name}</h1>

      {business.sample && (
        <p className="notice">
          Dados de exemplo. Este estabelecimento não existe e não deve ser publicado.
        </p>
      )}

      <p>
        <strong>Serviços:</strong> {categoryNames.join(", ")}
      </p>

      <h2>Unidades</h2>
      <ul className="card-list">
        {business.locations.map((l, i) => (
          <li key={i}>
            <div>{l.address}</div>
            <div className="muted">
              {getArea(l.areaSlug)?.name ?? l.areaSlug}
              {l.phone ? ` · ${l.phone}` : ""}
              {l.hours ? ` · ${l.hours}` : ""}
            </div>
          </li>
        ))}
      </ul>

      <h2>Certificações e verificação</h2>
      {business.certifications.length === 0 ? (
        <p className="muted">Nenhuma certificação verificada.</p>
      ) : (
        <ul>
          {business.certifications.map((c, i) => (
            <li key={i}>
              {c.type} · {c.reference} · verificado em {c.verifiedAt}
            </li>
          ))}
        </ul>
      )}

      <p className="muted">Fonte dos dados: {business.source}</p>

      {jsonLd.map((obj, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(obj) }}
        />
      ))}
    </main>
  );
}
