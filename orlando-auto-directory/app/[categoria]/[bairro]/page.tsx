import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  MIN_LISTINGS_TO_INDEX,
  activeCategories,
  allAreas,
  getArea,
  getCategory,
  isIndexable,
  listingsFor,
} from "@/lib/directory";

// Só gera as combinações conhecidas; qualquer outra URL vira 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return activeCategories().flatMap((c) =>
    allAreas().map((a) => ({ categoria: c.slug, bairro: a.slug })),
  );
}

type Props = { params: Promise<{ categoria: string; bairro: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { categoria, bairro } = await params;
  const category = getCategory(categoria);
  const area = getArea(bairro);
  if (!category || !area) return {};

  return {
    title: `${category.name} em ${area.name}, FL`,
    description: `${category.name} em ${area.name} (condado de ${area.county}), com listagens verificadas.`,
    robots: isIndexable(categoria, bairro) ? undefined : { index: false, follow: true },
  };
}

export default async function CategoryAreaPage({ params }: Props) {
  const { categoria, bairro } = await params;
  const category = getCategory(categoria);
  const area = getArea(bairro);
  if (!category || !area) notFound();

  const items = listingsFor(categoria, bairro);
  const indexable = isIndexable(categoria, bairro);

  return (
    <main>
      <p className="crumbs">
        <Link href="/">Início</Link> › {category.name} › {area.name}
      </p>
      <h1>
        {category.name} em {area.name}
      </h1>
      <p>{category.intro}</p>

      {!indexable && (
        <p className="notice">
          Página em construção: ainda não há {MIN_LISTINGS_TO_INDEX} listagens verificadas para
          esta combinação, então ela não é indexada pelo Google.
        </p>
      )}

      {items.length === 0 ? (
        <p className="muted">Nenhuma listagem cadastrada ainda.</p>
      ) : (
        <ul className="card-list">
          {items.map((b) => (
            <li key={b.slug}>
              <Link href={`/listagem/${b.slug}`}>
                <strong>{b.name}</strong>
              </Link>
              <div className="muted">
                {b.locations
                  .filter((l) => l.areaSlug === bairro)
                  .map((l) => l.address)
                  .join(" · ")}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
