/**
 * Reserved ad box in a standard Google AdSense size. It is a placeholder: no ad
 * script runs here. To serve real ads, add your AdSense publisher id and the slot
 * ids, then render the <ins class="adsbygoogle"> element inside the matching box.
 * Reserving the exact size up front avoids layout shift when the ad loads.
 */
export type AdFormat =
  | "large-leaderboard" // 970x90
  | "leaderboard" // 728x90
  | "large-mobile-banner" // 320x100
  | "mobile-banner" // 320x50
  | "medium-rectangle" // 300x250
  | "large-rectangle" // 336x280
  | "half-page" // 300x600
  | "skyscraper"; // 160x600

export const AD_SIZES: Record<AdFormat, [number, number]> = {
  "large-leaderboard": [970, 90],
  leaderboard: [728, 90],
  "large-mobile-banner": [320, 100],
  "mobile-banner": [320, 50],
  "medium-rectangle": [300, 250],
  "large-rectangle": [336, 280],
  "half-page": [300, 600],
  skyscraper: [160, 600],
};

/** "desktop" shows from 768px up, "mobile" below it, "all" always. */
export default function AdSlot({
  format,
  label,
  show = "all",
  sticky = false,
}: {
  format: AdFormat;
  label: string;
  show?: "all" | "desktop" | "mobile";
  sticky?: boolean;
}) {
  const [width, height] = AD_SIZES[format];
  const visibility = show === "desktop" ? "ad-desktop" : show === "mobile" ? "ad-mobile" : "";

  return (
    <div className={`ad-wrap ${visibility} ${sticky ? "ad-sticky" : ""}`}>
      <aside
        className="ad"
        style={{ width, height }}
        data-ad-format={format}
        aria-label={label}
      >
        <span className="ad-label">{label}</span>
        <span className="ad-size">
          {width}×{height}
        </span>
      </aside>
    </div>
  );
}
