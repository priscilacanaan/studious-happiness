import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AdSlot from "@/components/AdSlot";
import { articles } from "@/data/articles";
import { dict, isLang, langs } from "@/lib/i18n";

export const dynamicParams = false;

export function generateStaticParams() {
  return langs.map((lang) => ({ lang }));
}

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return {
    title: dict[lang].blogTitle,
    description: dict[lang].blogSubtitle,
    alternates: {
      canonical: `/${lang}/blog`,
      languages: Object.fromEntries(langs.map((l) => [l, `/${l}/blog`])),
    },
  };
}

export default async function BlogIndexPage({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = dict[lang];

  return (
    <main className="container">
      <div className="layout-2col">
        <div>
          <p className="crumbs">
            <Link href={`/${lang}`}>{d.home}</Link> › {d.blogNav}
          </p>
          <h1>{d.blogTitle}</h1>
          <p className="muted">{d.blogSubtitle}</p>

          <ul className="faq-list">
            {articles.map((a) => (
              <li key={a.slug}>
                <Link href={`/${lang}/blog/${a.slug}`} className="faq-title">
                  {a.question[lang]}
                </Link>
                <p className="muted">{a.short[lang]}</p>
              </li>
            ))}
          </ul>
        </div>

        <aside className="sidebar">
          <AdSlot format="medium-rectangle" label={d.adLabel} />
        </aside>
      </div>
    </main>
  );
}
