import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AdSlot from "@/components/AdSlot";
import { claimPage } from "@/data/pages";
import { claimEmail } from "@/lib/directory";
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
    title: claimPage[lang].title,
    description: claimPage[lang].intro,
    alternates: {
      canonical: `/${lang}/claim`,
      languages: Object.fromEntries(langs.map((l) => [l, `/${l}/claim`])),
    },
  };
}

export default async function ClaimPage({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = dict[lang];
  const c = claimPage[lang];
  const mailto = `mailto:${claimEmail}?subject=${encodeURIComponent(c.mailSubject)}&body=${encodeURIComponent(c.mailBody)}`;

  return (
    <main className="container">
      <div className="layout-2col">
        <article className="info-page">
          <p className="crumbs">
            <Link href={`/${lang}`}>{d.home}</Link> › {d.navClaim}
          </p>
          <h1>{c.title}</h1>
          <p>{c.intro}</p>

          <h2>{c.benefitsHeading}</h2>
          <ul>
            {c.benefits.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>

          <h2>{c.stepsHeading}</h2>
          <ol>
            {c.steps.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>

          <h2>{c.verifiedHeading}</h2>
          <p>{c.verifiedText}</p>

          <h2>{c.sendHeading}</h2>
          <ul>
            {c.sendList.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <p className="muted">{c.notListed}</p>

          <p>
            <a className="btn btn-primary" href={mailto}>
              {c.button}
            </a>
          </p>
        </article>

        <aside className="sidebar">
          <AdSlot format="medium-rectangle" label={d.adLabel} />
        </aside>
      </div>
    </main>
  );
}
