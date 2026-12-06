import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import AdSlot from "@/components/AdSlot";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { siteUrl } from "@/lib/directory";
import { dict, isLang, langs } from "@/lib/i18n";
import "../globals.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return langs.map((lang) => ({ lang }));
}

type Props = { children: ReactNode; params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const d = dict[lang];
  return {
    metadataBase: new URL(siteUrl),
    title: { default: d.siteName, template: `%s · ${d.siteName}` },
    description: d.siteDescription,
  };
}

export default async function LocaleLayout({ children, params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = dict[lang];

  return (
    <html lang={lang}>
      <body>
        <header className="site-header">
          <Link href={`/${lang}`} className="brand">
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20">
                <path
                  d="M3 15v-3l2-5h14l2 5v3h-2a2.5 2.5 0 0 1-5 0H10a2.5 2.5 0 0 1-5 0H3Zm3.2-5h11.6l-1-2.5H7.2L6.2 10Z"
                  fill="currentColor"
                />
              </svg>
            </span>
            {d.siteName}
          </Link>
          <div className="header-actions">
            <Link href={`/${lang}/blog`} className="nav-link">
              {d.blogNav}
            </Link>
            <LanguageSwitcher current={lang} />
          </div>
        </header>

        {children}

        {/* Leaderboard before the footer on every page, with a mobile equivalent. */}
        <AdSlot format="leaderboard" show="desktop" label={d.adLabel} />
        <AdSlot format="mobile-banner" show="mobile" label={d.adLabel} />

        <footer className="site-footer">
          <p className="footer-links">
            <Link href={`/${lang}/claim`}>{d.navClaim}</Link>
            {" · "}
            <Link href={`/${lang}/advertise`}>{d.navAdvertise}</Link>
          </p>
          <p>{d.footer}</p>
          <p>{d.attribution}</p>
        </footer>
      </body>
    </html>
  );
}
