"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { langLabels, langs } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

/** Swaps the first path segment (/en, /es, /pt) and keeps the rest of the URL. */
export default function LanguageSwitcher({ current }: { current: Lang }) {
  const pathname = usePathname() || `/${current}`;
  const rest = pathname.split("/").slice(2).join("/");

  return (
    <nav className="lang" aria-label="Language">
      {langs.map((l) =>
        l === current ? (
          <strong key={l} aria-current="true" title={langLabels[l].full}>
            {langLabels[l].short}
          </strong>
        ) : (
          <Link key={l} href={`/${l}${rest ? `/${rest}` : ""}`} hrefLang={l} title={langLabels[l].full}>
            {langLabels[l].short}
          </Link>
        ),
      )}
    </nav>
  );
}
