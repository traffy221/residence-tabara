/** Carte de la région, tracée à partir de coordonnées réelles. Les points marquent les villes, pas l'adresse des maisons. */
const K = 800;
const project = ([lat, lng]: [number, number]) => [(lng + 17.6) * K * 0.968, (14.98 - lat) * K] as const;

const COAST: [number, number][] = [
  [15.9, -16.5], [15.05, -17.0], [14.98, -17.06], [14.92, -17.12], [14.86, -17.22], [14.8, -17.33], [14.78, -17.4], [14.76, -17.47], [14.745, -17.525],
  [14.7, -17.49], [14.66, -17.44], [14.69, -17.425], [14.73, -17.42], [14.75, -17.36], [14.725, -17.28], [14.69, -17.22], [14.64, -17.18],
  [14.6, -17.15], [14.55, -17.11], [14.49, -17.085], [14.46, -17.06], [14.44, -17.03], [14.41, -16.97], [14.34, -16.94], [14.23, -16.87],
  [14.15, -16.83], [14.05, -16.76], [13.3, -16.55],
];

const n = (v: number) => v.toFixed(0);
const coast = (() => {
  const pts = COAST.map(project);
  let d = `M${n(pts[0][0])} ${n(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i];
    const [nx, ny] = pts[i + 1];
    d += `Q${n(x)} ${n(y)} ${n((x + nx) / 2)} ${n((y + ny) / 2)}`;
  }
  return d;
})();

const DAKAR = project([14.69, -17.44]);
const JUNCTION = project([14.73, -17.2]);
const AIRPORT = project([14.67, -17.07]);
const THIES = project([14.79, -16.93]);
const SALY = project([14.445, -17.015]);
const at = (p: readonly [number, number]) => `${n(p[0])} ${n(p[1])}`;

/** `focus` met en avant la ville de la maison affichée ; sans lui, les deux villes ont le même poids. */
export function Carte({ label, airport, ocean, focus, className }: { label: string; airport: string; ocean: string; focus?: "thies" | "saly"; className?: string }) {
  return (
    <svg viewBox="0 0 775 704" role="img" aria-label={label} overflow="visible" className={className}>
      <rect x="-1200" y="-1200" width="3200" height="3200" fill="#2c5a86" />
      <path d={`${coast}L2000 1400V-800Z`} fill="var(--sable)" stroke="var(--color-creme)" strokeWidth="5" strokeLinejoin="round" />
      <g fill="none" stroke="var(--color-terre-500)" strokeWidth="5" strokeLinecap="round" strokeDasharray="1 13">
        <path d={`M${at(DAKAR)}Q${at(project([14.765, -17.36]))} ${at(JUNCTION)}T${at(AIRPORT)}`} />
        <path d={`M${at(AIRPORT)}Q${at(project([14.7, -16.96]))} ${at(THIES)}`} />
        <path d={`M${at(AIRPORT)}Q${at(project([14.55, -17.01]))} ${at(SALY)}`} />
      </g>
      <g fill="var(--color-nuit-900)">
        <circle cx={DAKAR[0]} cy={DAKAR[1]} r="8" />
        <circle cx={AIRPORT[0]} cy={AIRPORT[1]} r="8" />
      </g>
      <g fill="var(--color-terre-500)" stroke="var(--color-creme)" strokeWidth="5">
        <circle cx={THIES[0]} cy={THIES[1]} r={focus === "saly" ? 9 : 16} />
        <circle cx={SALY[0]} cy={SALY[1]} r={focus === "thies" ? 9 : 16} />
      </g>
      <g className="font-display" fill="var(--color-nuit-900)">
        <text x={THIES[0] + 30} y={THIES[1] + (focus === "saly" ? 12 : 18)} fontSize={focus === "saly" ? 38 : 60}>Thiès</text>
        <text x={SALY[0] + 34} y={SALY[1] + (focus === "thies" ? 14 : 20)} fontSize={focus === "thies" ? 38 : 60}>Saly</text>
      </g>
      <g className="font-sans" fontSize="30" fontWeight="500">
        <text x={AIRPORT[0] + 22} y={AIRPORT[1] + 16} fill="var(--color-nuit-900)">{airport}</text>
        <text x={DAKAR[0] - 34} y={DAKAR[1] + 62} fill="var(--color-creme)">Dakar</text>
        <text x="96" y="500" fill="var(--color-creme)">{ocean}</text>
      </g>
    </svg>
  );
}
