/** Car rapide peint, emblème des routes sénégalaises. */
function Wheel({ cx }: { cx: number }) {
  return (
    <g>
      <circle cx={cx} cy="158" r="23" fill="#0c1830" />
      <circle cx={cx} cy="158" r="13" fill="#ffb01f" />
      <path d={`M${cx - 12} 158H${cx + 12}M${cx} 146V170`} stroke="#c2263f" strokeWidth="4" />
      <circle cx={cx} cy="158" r="4.5" fill="#fff1d6" />
    </g>
  );
}

const DIAMONDS = Array.from({ length: 13 }, (_, i) => 24 + i * 20);

export function CarRapide({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 360 184" aria-hidden className={className}>
      <g>
        {/* Bagages */}
        <path d="M62 34C60 14 84 8 98 16C110 4 134 8 136 34Z" fill="#c2263f" />
        <rect x="140" y="12" width="46" height="22" rx="3" fill="#1d6f78" />
        <path d="M148 12V34M178 12V34" stroke="#fff1d6" strokeWidth="2.5" />
        <path d="M192 34C192 18 206 12 220 16C236 12 242 24 240 34Z" fill="#f2703a" />
        <path d="M34 35H262M42 35V43M98 35V43M154 35V43M210 35V43M254 35V43" stroke="#0c1830" strokeWidth="4" strokeLinecap="round" />
        {/* Caisse */}
        <path d="M18 56C18 46 24 41 34 41H258C274 41 284 50 291 66L303 96H18Z" fill="#ffb01f" />
        <path d="M14 94H304C328 96 344 104 346 122V150H14Z" fill="#14558f" />
        <path d="M14 91H302V99H14Z" fill="#fff1d6" />
        <path d="M14 136H346V143H14Z" fill="#c2263f" />
        {/* Vitres */}
        {[34, 78, 122, 166].map((x) => <rect key={x} x={x} y="53" width="37" height="31" rx="4" fill="#14233f" />)}
        <path d="M212 57C212 54 214 53 217 53H256C266 53 272 59 276 68L283 84H212Z" fill="#14233f" />
        <path d="M246 53V84" stroke="#ffb01f" strokeWidth="5" />
        {/* Décor peint */}
        {DIAMONDS.map((x, i) => <path key={x} d={`M${x} 128l7-7 7 7-7 7Z`} fill={i % 2 ? "#ffb01f" : "#fff1d6"} />)}
        <text x="96" y="118" fill="#fff1d6" fontSize="19" fontWeight="700" letterSpacing="5" style={{ fontFamily: "var(--font-body)" }}>TABARA</text>
        <path d="M54 102l2.6 5.6 6 .7-4.400 4.200 1.200 6-5.400-3-5.400 3 1.200-6-4.400-4.200 6-.7ZM222 102l2.600 5.600 6 .7-4.400 4.200 1.200 6-5.400-3-5.400 3 1.200-6-4.400-4.200 6-.7Z" fill="#ffb01f" />
        <path d="M252 99V150" stroke="#0d3d69" strokeWidth="2.5" />
        <circle cx="334" cy="119" r="8" fill="#fff1d6" />
        <path d="M6 146H352V155H6Z" fill="#0c1830" />
      </g>
      <Wheel cx={76} />
      <Wheel cx={286} />
    </svg>
  );
}
