// Self-contained theater illustration, independent of the poster service.
export function Cinema({ backdrop = false }: { backdrop?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox={backdrop ? "0 0 800 800" : "0 0 800 960"}
      className="absolute inset-0 size-full"
      preserveAspectRatio="xMidYMid slice"
      style={backdrop ? {
        // Keep the screen below stacked mobile cards and extend seat rows on wide monitors.
        top: "auto",
        height: "min(100dvh, 115vw)",
        maxWidth: "100dvh",
        marginInline: "auto",
        overflow: "visible",
      } : undefined}
    >
      <defs>
        <radialGradient id="glow">
          <stop stopColor="#36ebbd" stopOpacity=".65" />
          <stop offset="1" stopColor="#071523" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#0c2849" />
          <stop offset=".46" stopColor="#218789" />
          <stop offset=".74" stopColor="#b5ffd9" />
          <stop offset="1" stopColor="#329ca4" />
        </linearGradient>
        <linearGradient id="velvet" x2="0" y2="1">
          <stop stopColor="#ed7a67" />
          <stop offset=".065" stopColor="#9d3341" />
          <stop offset=".32" stopColor="#4b162c" />
          <stop offset=".85" stopColor="#0b0c1c" />
        </linearGradient>
        <linearGradient id="shade" x2="0" y2="1">
          <stop stopColor="#050c17" stopOpacity="0" />
          <stop offset="1" stopColor="#050c17" />
        </linearGradient>
        <pattern id="stars" width="142" height="93" patternUnits="userSpaceOnUse">
          <path stroke="#eefffa" strokeLinecap="round" strokeWidth="2" d="M8 19h.1 M32 51h.1 M95 42h.1 M55 80h.1 M110 7h.1 M133 72h.1" />
        </pattern>
        <g id="seat">
          <rect width="92" height="96" rx="24" fill="url(#velvet)" stroke="#0c0b19" strokeWidth="3" />
          <rect x="8" y="8" width="76" height="79" rx="18" fill="none" stroke="#2c0d20" opacity=".55" />
        </g>
        <g id="row">
          {Array.from({ length: 8 }, (_, i) => <use key={i} href="#seat" x={58 + i * 96} />)}
          <path d="M28 12h16" stroke="#ffb57c" strokeWidth="4" strokeLinecap="round" />
        </g>
      </defs>
      <ellipse cx="400" cy="430" rx="680" ry="490" fill="url(#glow)" />
      <path d="M0 0 110 264H690L800 0M0 960 110 574H690L800 960" fill="#040b19" opacity=".56" />
      <path d="M44 0 137 237H663L756 0M115 0 186 207H614L685 0" fill="none" stroke="#57929a" opacity=".18" strokeWidth="3" />
      <g transform="translate(100 273)">
        <rect width="600" height="292" fill="url(#sky)" stroke="#091623" strokeWidth="12" />
        <rect x="6" y="6" width="588" height="150" fill="url(#stars)" opacity=".7" />
        <circle cx="348" cy="140" r="100" fill="#bcffcc" opacity=".1" />
        <circle cx="348" cy="140" r="78" fill="#bcffcc" opacity=".15" />
        <circle cx="348" cy="140" r="60" fill="#f6ffdb" />
        <path d="m114 93 93-47-90 49z" fill="#cafff5" />
        <path d="M6 178 84 138 108 152 189 95 264 164 280 157 348 189 412 132 436 148 532 91 594 145V225H6Z" fill="#449595" />
        <path d="M6 113 116 172 165 150 242 192 297 183 364 209 472 147 500 158 594 112V224H6Z" fill="#13616b" />
        <path d="M6 161 64 176 86 170 154 205 220 219 326 224H6ZM594 143 489 192 460 187 394 216 342 224H594Z" fill="#0a334c" />
        <path d="M310 228h76m-62 6h41m-53 6h62m-34 7h30m-44 9h22m4 0h21m-35 12h22" stroke="#eeffde" strokeWidth="3" opacity=".8" />
        <path d="M6 211 68 216 170 243 87 247 220 271 244 286H6ZM594 188 541 231 432 248 513 255 412 286H594Z" fill="#071e34" />
      </g>
      <path d="M0 611Q400 651 800 611" fill="none" stroke="#e8996f" strokeWidth="2" opacity=".7" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <g key={i} transform={`translate(400 ${641 + i * 28 + i * i * 5}) scale(${0.55 + i * 0.18})`}>
          <use href="#row" />
          <use href="#row" transform="scale(-1 1)" />
        </g>
      ))}
      <rect x="-1000" y="700" width="2800" height="260" fill="url(#shade)" />
    </svg>
  );
}
