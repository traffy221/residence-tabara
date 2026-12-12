/** Éléments dessinés du paysage : baobabs de Thiès, palmiers et reflets de Saly. */

/** Générateur déterministe : le dessin est identique à chaque rendu. */
export function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Ramure nue du baobab : un tracé par épaisseur de branche. */
function branches(seed: number): { d: string; width: number }[] {
  const rand = rng(seed);
  const levels: string[] = ["", "", "", "", "", ""];
  const grow = (x: number, y: number, angle: number, length: number, level: number) => {
    const bend = angle + (rand() - 0.5) * 0.5;
    const mx = x + Math.cos(bend) * length * 0.5;
    const my = y + Math.sin(bend) * length * 0.5;
    const ex = x + Math.cos(angle) * length;
    const ey = y + Math.sin(angle) * length;
    levels[level] += `M${x.toFixed(1)} ${y.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
    if (level === levels.length - 1) return;
    const spread = 0.34 + rand() * 0.3;
    const next = length * (0.66 + rand() * 0.14);
    grow(ex, ey, angle - spread, next, level + 1);
    grow(ex, ey, angle + spread * (0.7 + rand() * 0.5), next * 0.94, level + 1);
    if (level > 0 && level < 4 && rand() > 0.55) grow(ex, ey, angle + (rand() - 0.5) * 0.3, next * 0.8, level + 1);
  };
  for (const [x, y, angle, length] of [
    [-26, -188, -2.72, 66],
    [-16, -200, -2.2, 72],
    [0, -206, -1.6, 74],
    [16, -200, -1.0, 72],
    [26, -188, -0.42, 66],
  ]) grow(x, y, angle, length, 0);
  const widths = [17, 10, 6, 3.4, 1.9, 1.1];
  return levels.map((d, i) => ({ d, width: widths[i] }));
}

const TREE_A = branches(4217);
const TREE_B = branches(981);

/** Dessins définis une seule fois par page, puis réutilisés avec `<use>` pour garder une page légère. */
export function SceneDefs() {
  return (
    <svg width="0" height="0" aria-hidden>
      <defs>
        {[TREE_A, TREE_B].map((tree, i) => (
          <g key={i} id={`baobab-${i}`} fill="none" stroke="currentColor" strokeLinecap="round">
            <path stroke="none" fill="currentColor" d="M-62 6C-44-18-46-60-42-104C-39-142-38-168-34-196C-14-214 14-214 34-196C38-168 40-142 43-104C47-60 46-18 66 6Z" />
            {tree.map(({ d, width }) => <path key={width} d={d} strokeWidth={width} />)}
          </g>
        ))}
        <g id="palmier">
          <path d="M-9 0C-8-150 14-300 70-432L78-428C34-296 12-150 13 0Z" fill="currentColor" />
          <path d={FRONDS} transform="translate(74 -430)" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      </defs>
    </svg>
  );
}

export function Baobab({ x, y, s, color, variant = 0 }: { x: number; y: number; s: number; color: string; variant?: 0 | 1 }) {
  return <use href={`#baobab-${variant}`} transform={`translate(${x} ${y}) scale(${s})`} color={color} />;
}

/** Palme : nervure courbe et folioles fines. */
function frond(angle: number, length: number, droop: number): string {
  const ex = Math.cos(angle) * length;
  const ey = Math.sin(angle) * length + droop;
  const cx = Math.cos(angle) * length * 0.55;
  const cy = Math.sin(angle) * length * 0.95 - 14;
  let d = `M0 0Q${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
  for (let i = 3; i <= 26; i++) {
    const t = i / 26;
    const px = 2 * (1 - t) * t * cx + t * t * ex;
    const py = 2 * (1 - t) * t * cy + t * t * ey;
    const tangent = Math.atan2(2 * (1 - t) * cy + 2 * t * (ey - cy), 2 * (1 - t) * cx + 2 * t * (ex - cx));
    const leaf = 46 * Math.sin(Math.PI * Math.min(1, t * 0.82 + 0.16)) + 8;
    for (const side of [-1, 1]) {
      const a = tangent + side * 0.85;
      d += `M${px.toFixed(1)} ${py.toFixed(1)}q${(Math.cos(a) * leaf * 0.5).toFixed(1)} ${(Math.sin(a) * leaf * 0.5).toFixed(1)} ${(Math.cos(a) * leaf).toFixed(1)} ${(Math.sin(a) * leaf + leaf * 0.35).toFixed(1)}`;
    }
  }
  return d;
}

const FRONDS = [
  [-2.95, 190, 78], [-2.6, 205, 40], [-2.15, 190, 12], [-1.7, 170, 0], [-1.25, 180, 4],
  [-0.8, 200, 26], [-0.4, 205, 62], [-0.05, 180, 98], [3.3, 165, 110],
].map(([a, l, d]) => frond(a, l, d)).join("");

export function Palm({ x, y, s, flip = false, color }: { x: number; y: number; s: number; flip?: boolean; color: string }) {
  return <use href="#palmier" transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} color={color} />;
}

/** Reflets : traits horizontaux fins sous la source de lumière. */
export function glints(seed: number, cx: number, y0: number, y1: number, count: number): string {
  const rand = rng(seed);
  let d = "";
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const y = y0 + (y1 - y0) * t * t;
    const half = (14 + 70 * t) * (0.35 + rand() * 0.8);
    const x = cx + (rand() - 0.5) * (30 + 110 * t);
    d += `M${(x - half).toFixed(0)} ${y.toFixed(0)}H${(x + half).toFixed(0)}`;
  }
  return d;
}

/** Côté du paysage où se trouve une maison. */
export const sceneFor = (slug: string) => (slug === "saly" ? "saly" : "thies");
