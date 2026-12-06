"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import BusinessModal, { type CardData, type CardLabels } from "@/components/BusinessModal";
import type { Lang } from "@/lib/types";

/**
 * A normal link to the listing page that, on a plain click, opens the details card instead.
 * Ctrl/Cmd/Shift-click and search engines still get the real page.
 */
export default function CardLink({
  lang,
  data,
  labels,
  children,
}: {
  lang: Lang;
  data: CardData;
  labels: CardLabels;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Link
        href={`/${lang}/listing/${data.slug}`}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          e.preventDefault();
          setOpen(true);
        }}
      >
        {children}
      </Link>
      <BusinessModal lang={lang} data={open ? data : null} labels={labels} onClose={() => setOpen(false)} />
    </>
  );
}
