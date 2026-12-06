import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { mediaKit } from "@/data/pages";
import { adsEmail } from "@/lib/directory";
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
    title: mediaKit[lang].title,
    description: mediaKit[lang].intro,
    alternates: {
      canonical: `/${lang}/advertise`,
      languages: Object.fromEntries(langs.map((l) => [l, `/${l}/advertise`])),
    },
  };
}

export default async function AdvertisePage({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = dict[lang];
  const k = mediaKit[lang];
  const mailto = `mailto:${adsEmail}?subject=${encodeURIComponent(k.mailSubject)}&body=${encodeURIComponent(k.mailBody)}`;

  return (
    <main className="container">
      <article className="info-page">
        <p className="crumbs">
          <Link href={`/${lang}`}>{d.home}</Link> › {d.navAdvertise}
        </p>
        <h1>{k.title}</h1>
        <p>{k.intro}</p>

        <h2>{k.aboutHeading}</h2>
        {k.about.map((t) => (
          <p key={t}>{t}</p>
        ))}

        <h2>{k.audienceHeading}</h2>
        <ul>
          {k.audience.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <p className="muted">{k.trafficNote}</p>

        <h2>{k.formatsHeading}</h2>
        <table className="kit-table">
          <thead>
            <tr>
              <th>{k.colPage}</th>
              <th>{k.colFormats}</th>
            </tr>
          </thead>
          <tbody>
            {k.placements.map((p) => (
              <tr key={p.page}>
                <td>{p.page}</td>
                <td>{p.formats}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted">{k.formatsNote}</p>

        <h2>{k.optionsHeading}</h2>
        <ul>
          {k.options.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <p>{k.ratesNote}</p>

        <h2>{k.guidelinesHeading}</h2>
        <ul>
          {k.guidelines.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>

        <p>
          <a className="btn btn-primary" href={mailto}>
            {k.button}
          </a>
        </p>
      </article>
    </main>
  );
}
