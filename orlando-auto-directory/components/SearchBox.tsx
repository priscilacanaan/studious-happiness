"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import BusinessModal, { type CardData, type CardLabels } from "@/components/BusinessModal";
import type { Lang } from "@/lib/types";

export interface SearchItem {
  slug: string;
  name: string;
  categorySlugs: string[];
  categoryNames: string[];
  areaSlugs: string[];
  areaNames: string[];
  address: string;
  statusLabel: string;
  card: CardData;
}

interface Option {
  slug: string;
  name: string;
}

interface Labels {
  placeholder: string;
  label: string;
  allServices: string;
  allAreas: string;
  noResults: string;
  viewAll: string;
  resultsCount: string; // already formatted for the current results (see below)
}

const normalize = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export default function SearchBox({
  lang,
  items,
  categories,
  areas,
  labels,
  countLabels,
  cardLabels,
}: {
  lang: Lang;
  items: SearchItem[];
  categories: Option[];
  areas: Option[];
  labels: Omit<Labels, "resultsCount">;
  /** [singular, plural] words, e.g. ["result", "results"] */
  countLabels: [string, string];
  cardLabels: CardLabels;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [area, setArea] = useState("");
  const [selected, setSelected] = useState<CardData | null>(null);

  const active = query.trim() !== "" || category !== "" || area !== "";

  const results = useMemo(() => {
    const q = normalize(query.trim());
    return items.filter((it) => {
      if (category && !it.categorySlugs.includes(category)) return false;
      if (area && !it.areaSlugs.includes(area)) return false;
      if (!q) return true;
      const haystack = normalize(
        [it.name, ...it.categoryNames, ...it.areaNames, it.address].join(" "),
      );
      return q.split(/\s+/).every((word) => haystack.includes(word));
    });
  }, [items, query, category, area]);

  const shown = results.slice(0, 8);

  return (
    <div className="search-card" role="search">
      <div className="search-row">
        <label className="search-input">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M16.5 16.5 21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span className="sr-only">{labels.label}</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={labels.placeholder}
            autoComplete="off"
          />
        </label>
        <select
          aria-label={labels.allServices}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">{labels.allServices}</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <select aria-label={labels.allAreas} value={area} onChange={(e) => setArea(e.target.value)}>
          <option value="">{labels.allAreas}</option>
          {areas.map((a) => (
            <option key={a.slug} value={a.slug}>
              {a.name}
            </option>
          ))}
        </select>
      </div>

      {active && (
        <div className="search-results" aria-live="polite">
          <p className="results-meta">
            {results.length} {results.length === 1 ? countLabels[0] : countLabels[1]}
          </p>
          {shown.length === 0 ? (
            <p className="muted">{labels.noResults}</p>
          ) : (
            <ul>
              {shown.map((it) => (
                <li key={it.slug}>
                  <Link
                    href={`/${lang}/listing/${it.slug}`}
                    className="result"
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                      e.preventDefault();
                      setSelected(it.card);
                    }}
                  >
                    <span className="result-name">{it.name}</span>
                    <span className="result-sub">
                      {it.categoryNames.slice(0, 3).join(" · ")} · {it.areaNames.join(", ")}
                    </span>
                    <span className="badge">{it.statusLabel}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {category && area && (
            <Link className="view-all" href={`/${lang}/${category}/${area}`}>
              {labels.viewAll} →
            </Link>
          )}
        </div>
      )}
      <BusinessModal lang={lang} data={selected} labels={cardLabels} onClose={() => setSelected(null)} />
    </div>
  );
}
