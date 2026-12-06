/**
 * Original illustration: a car driving along an Orlando road at dusk, with palms
 * and a city skyline. Pure SVG, no external assets.
 */
export default function RoadHero({ className }: { className?: string }) {
  const skyline: Array<[number, number, number]> = [
    // x, width, height (bottom at the curb, y = 448)
    [560, 40, 70],
    [606, 34, 110],
    [646, 46, 84],
    [698, 30, 150],
    [734, 52, 96],
    [792, 36, 128],
    [834, 28, 176],
    [868, 54, 104],
    [928, 40, 82],
    [974, 32, 118],
    [1012, 50, 74],
  ];

  return (
    <svg
      className={className}
      viewBox="0 0 1440 560"
      preserveAspectRatio="xMaxYMax slice"
      role="img"
      aria-label="A car driving on an Orlando road at sunset"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b1d4a" />
          <stop offset="0.45" stopColor="#4b3a8f" />
          <stop offset="0.78" stopColor="#ff7a59" />
          <stop offset="1" stopColor="#ffc36b" />
        </linearGradient>
        <radialGradient id="sunGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffe3a3" stopOpacity="0.95" />
          <stop offset="1" stopColor="#ffb86b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="beam" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff3c4" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff3c4" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff6b3d" />
          <stop offset="1" stopColor="#d9482a" />
        </linearGradient>
        <g id="palm">
          <path d="M0 0 C -6 -50 6 -95 0 -140" stroke="#13143a" strokeWidth="7" fill="none" strokeLinecap="round" />
          <g stroke="#13143a" strokeWidth="5" fill="none" strokeLinecap="round">
            <path d="M0 -140 Q -45 -168 -86 -132" />
            <path d="M0 -140 Q -30 -186 -62 -176" />
            <path d="M0 -140 Q 0 -190 -8 -196" />
            <path d="M0 -140 Q 34 -186 66 -174" />
            <path d="M0 -140 Q 48 -166 88 -128" />
            <path d="M0 -140 Q -60 -128 -78 -96" />
            <path d="M0 -140 Q 60 -126 80 -94" />
          </g>
        </g>
      </defs>

      {/* Sky and sun */}
      <rect width="1440" height="560" fill="url(#sky)" />
      <circle cx="900" cy="372" r="150" fill="url(#sunGlow)" />
      <circle cx="900" cy="372" r="64" fill="#ffe3a3" />

      {/* Skyline */}
      <g fill="#241f58" opacity="0.92">
        {skyline.map(([x, w, h], i) => (
          <rect key={i} x={x} y={448 - h} width={w} height={h} />
        ))}
      </g>
      <g fill="#ffd98a" opacity="0.55">
        {skyline.flatMap(([x, w, h], i) =>
          [0, 1, 2].map((r) => (
            <rect key={`${i}-${r}`} x={x + 7} y={448 - h + 14 + r * 22} width={w - 14} height="4" />
          )),
        )}
      </g>

      {/* Palms */}
      <use href="#palm" transform="translate(70 448) scale(1.15)" />
      <use href="#palm" transform="translate(250 448) scale(0.8)" />
      <use href="#palm" transform="translate(1210 448) scale(0.75)" />
      <use href="#palm" transform="translate(1385 448) scale(1.25)" />

      {/* Ground and road */}
      <rect y="448" width="1440" height="112" fill="#12143a" />
      <rect y="448" width="1440" height="8" fill="#3b3f73" />
      <rect y="456" width="1440" height="76" fill="#22254f" />
      <line x1="0" y1="494" x2="1440" y2="494" stroke="#ffcf75" strokeWidth="3" strokeDasharray="44 34" opacity="0.85" />
      <rect y="532" width="1440" height="28" fill="#0d0f2b" />

      {/* Car, facing right */}
      <g transform="translate(1040 520) scale(1.18)">
        <ellipse cx="0" cy="3" rx="178" ry="9" fill="#000" opacity="0.4" />
        <polygon points="154,-44 470,-110 470,-6" fill="url(#beam)" />
        <g stroke="#ffffff" strokeWidth="3" opacity="0.18" strokeLinecap="round">
          <line x1="-330" y1="-60" x2="-200" y2="-60" />
          <line x1="-380" y1="-40" x2="-210" y2="-40" />
          <line x1="-300" y1="-20" x2="-190" y2="-20" />
        </g>
        <path
          d="M-152 -18 L-152 -40 Q-150 -52 -126 -56 L-82 -62 Q-62 -94 -20 -96 L40 -96 Q76 -94 96 -64 L132 -56 Q154 -52 156 -36 L156 -18 Z"
          fill="url(#body)"
        />
        <path d="M-62 -64 Q-48 -86 -20 -88 L-4 -88 L-4 -64 Z" fill="#cfe9ff" opacity="0.9" />
        <path d="M8 -88 L38 -88 Q62 -86 78 -64 L8 -64 Z" fill="#cfe9ff" opacity="0.9" />
        <rect x="-152" y="-30" width="308" height="4" fill="#0000" stroke="#ffb199" strokeWidth="1.5" opacity="0.7" />
        <rect x="148" y="-48" width="10" height="9" rx="3" fill="#fff3c4" />
        <rect x="-155" y="-46" width="8" height="10" rx="3" fill="#ff3b3b" />
        {[-92, 94].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="-26" r="31" fill="#1a1b3a" />
            <circle cx={cx} cy="-26" r="25" fill="#101127" />
            <circle cx={cx} cy="-26" r="13" fill="#d5d9ef" />
            <circle cx={cx} cy="-26" r="5" fill="#8d92b6" />
          </g>
        ))}
      </g>
    </svg>
  );
}
