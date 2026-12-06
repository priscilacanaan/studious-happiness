import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AdSlot from "@/components/AdSlot";
import { articles } from "@/data/articles";
import { getCategory } from "@/lib/directory";
import { dict, isLang, langs } from "@/lib/i18n";

export const dynamicParams = false;

export function generateStaticParams() {
  return langs.flatMap((lang) => articles.map((a) => ({ lang, slug: a.slug })));
}

type Props = { params: Promise<{ lang: string; slug: string }> };

const getArticle = (slug: string) => articles.find((a) => a.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  const article = getArticle(slug);
  if (!isLang(lang) || !article) return {};
  return {
    title: article.question[lang],
    description: article.short[lang],
    alternates: {
      canonical: `/${lang}/blog/${slug}`,
      languages: Object.fromEntries(langs.map((l) => [l, `/${l}/blog/${slug}`])),
    },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { lang, slug } = await params;
  const article = getArticle(slug);
  if (!isLang(lang) || !article) notFound();
  const d = dict[lang];
  const cat = getCategory(article.categorySlug);

  // FAQPage structured data: the question and its answer, as shown on the page.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: article.question[lang],
        acceptedAnswer: { "@type": "Answer", text: article.body[lang].join(" ") },
      },
    ],
  };

  return (
    <main className="container">
      <div className="layout-2col">
        <article>
          <p className="crumbs">
            <Link href={`/${lang}`}>{d.home}</Link> › <Link href={`/${lang}/blog`}>{d.blogNav}</Link>
          </p>
          <h1>{article.question[lang]}</h1>

          <p className="short-answer">
            <strong>{d.answerLabel}:</strong> {article.short[lang]}
          </p>

          {article.body[lang].map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}

          {cat && (
            <p>
              <Link className="btn btn-primary" href={`/${lang}/${cat.slug}/kissimmee-us192`}>
                {d.relatedService}: {cat.name[lang]} →
              </Link>
            </p>
          )}

          <p className="muted">{d.blogDisclaimer}</p>
          <p>
            <Link href={`/${lang}/blog`}>← {d.backToBlog}</Link>
          </p>

          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        </article>

        <aside className="sidebar">
          <AdSlot format="medium-rectangle" label={d.adLabel} />
        </aside>
      </div>
    </main>
  );
}
