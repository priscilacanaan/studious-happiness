"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import AdSlot from "@/components/AdSlot";
import type { Lang, Photo } from "@/lib/types";

export interface CardLocation {
  address: string;
  areaName: string;
  phone?: string;
  hours?: string;
  website?: string;
}

export interface CardData {
  slug: string;
  name: string;
  badgeClass: string;
  statusLabel: string;
  categoryNames: string[];
  locations: CardLocation[];
  source: string;
  photo?: Photo;
  lgbtqFriendly?: boolean;
}

export interface CardLabels {
  close: string;
  phone: string;
  hours: string;
  website: string;
  directions: string;
  openPage: string;
  addressMissing: string;
  sourceLabel: string;
  locationsHeading: string;
  adLabel: string;
  lgbtqLabel: string;
}

const withScheme = (url: string) => (/^https?:\/\//.test(url) ? url : `https://${url}`);

const directionsUrl = (name: string, l: CardLocation) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${name} ${l.address || l.areaName} Florida`,
  )}`;

/** Details card for one business. Uses the native <dialog>: focus trap and Esc come for free. */
export default function BusinessModal({
  lang,
  data,
  labels,
  onClose,
}: {
  lang: Lang;
  data: CardData | null;
  labels: CardLabels;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (data && !dialog.open) dialog.showModal();
    if (!data && dialog.open) dialog.close();
  }, [data]);

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-label={data?.name}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // click on the backdrop
      }}
    >
      {data && (
        <div className="modal-body">
          {data.photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              className="modal-photo"
              src={data.photo.src}
              alt={data.photo.alt}
              width={data.photo.width}
              height={data.photo.height}
            />
          )}
          <div className="modal-head">
            <div>
              <h2 className="modal-title">{data.name}</h2>
              <span className={data.badgeClass}>{data.statusLabel}</span>
            </div>
            <button type="button" className="icon-btn" onClick={onClose} aria-label={labels.close}>
              ×
            </button>
          </div>

          <div className="chips">
            {data.categoryNames.map((n) => (
              <span key={n} className="chip">
                {n}
              </span>
            ))}
            {data.lgbtqFriendly && <span className="chip chip-pride">🏳️‍🌈 {labels.lgbtqLabel}</span>}
          </div>

          <h3 className="modal-sub">{labels.locationsHeading}</h3>
          {data.locations.map((l, i) => (
            <div key={i} className="modal-loc">
              <p className="modal-address">{l.address || labels.addressMissing}</p>
              <p className="muted">{l.areaName}</p>
              <dl className="details">
                {l.phone && (
                  <>
                    <dt>{labels.phone}</dt>
                    <dd>
                      <a href={`tel:${l.phone.replace(/[^+\d]/g, "")}`}>{l.phone}</a>
                    </dd>
                  </>
                )}
                {l.hours && (
                  <>
                    <dt>{labels.hours}</dt>
                    <dd>{l.hours}</dd>
                  </>
                )}
                {l.website && (
                  <>
                    <dt>{labels.website}</dt>
                    <dd>
                      <a href={withScheme(l.website)} rel="nofollow noopener" target="_blank">
                        {l.website}
                      </a>
                    </dd>
                  </>
                )}
              </dl>
              <a
                className="btn btn-ghost"
                href={directionsUrl(data.name, l)}
                target="_blank"
                rel="noopener"
              >
                {labels.directions} ↗
              </a>
            </div>
          ))}

          <p className="muted modal-source">
            {labels.sourceLabel}: {data.source}
          </p>
          <div className="modal-ad">
            <AdSlot format="mobile-banner" label={labels.adLabel} />
          </div>

          <Link className="btn btn-primary" href={`/${lang}/listing/${data.slug}`}>
            {labels.openPage} →
          </Link>
        </div>
      )}
    </dialog>
  );
}
