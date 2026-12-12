import { cn } from "@/lib/format";

const SIZES = { horizontal: [1115, 246], complet: [614, 540] } as const;

/** Logo de la résidence : `inverse` sur fond marine, `horizontal` là où la hauteur manque. */
export function Logo({ kind = "horizontal", inverse, className }: { kind?: keyof typeof SIZES; inverse?: boolean; className?: string }) {
  const [width, height] = SIZES[kind];
  return (
    // eslint-disable-next-line @next/next/no-img-element -- SVG : rien à optimiser
    <img src={`/logo/web-${kind}-${inverse ? "inverse" : "couleur"}.svg`} alt="Résidence Tabara" width={width} height={height} className={cn("w-auto max-w-none", className)} />
  );
}
