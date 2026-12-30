import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/format";
import { CarRapide } from "./CarRapide";
import { Baobab, glints, Palm, rng } from "./Scene";

/**
 * Un seul paysage, de Thiès (gauche) à Saly (droite), dont chaque page montre un endroit.
 * La variable CSS `--p` choisit le cadrage : 0.5 = Thiès, 1 = Saly. Aucune animation.
 * Chaque plan a sa propre largeur, d'où l'effet de profondeur (voir `.plan` dans globals.css).
 */
function Plan({ width, className, children }: { width: number; className?: string; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${width} 900`} aria-hidden className={cn("plan", className)} style={{ width: `${(width / 9).toFixed(1)}cqh` }}>
      {children}
    </svg>
  );
}

const GRASS = (() => {
  const rand = rng(1312);
  let d = "";
  for (let i = 0; i < 120; i++) {
    const x = 60 + rand() * 4500;
    const h = 14 + rand() * 26;
    d += `M${x.toFixed(0)} 668q${(rand() * 8 - 4).toFixed(0)} ${(-h / 2).toFixed(0)} ${(rand() * 20 - 10).toFixed(0)} ${(-h).toFixed(0)}`;
  }
  return d;
})();

export function Panorama({ children, car = false }: { children?: ReactNode; car?: boolean }) {
  return (
    <div className="panorama">
      <div className="ciel ciel-jour" />
      <div className="ciel ciel-soir" />
      <div className="soleil" />
      <div className="mer">
        <svg aria-hidden viewBox="0 0 400 380" preserveAspectRatio="xMidYMin meet" className="reflets">
          <path d={glints(77, 200, 8, 360, 34)} stroke="var(--astre)" strokeWidth="4" strokeLinecap="round" fill="none" />
        </svg>
      </div>

      <Plan width={3000}>
        <path d="M0 500C260 486 460 474 660 446C900 412 1080 372 1320 410C1560 446 1700 486 1900 506C2060 518 2200 521 2380 523C2060 534 1840 600 1700 900H0Z" fill="var(--dune-1)" />
        <path d="M0 546C260 520 520 530 800 506C1100 480 1400 500 1600 514C1740 520 1840 522 1960 524C1800 540 1640 620 1540 900H0Z" fill="var(--dune-2)" />
      </Plan>

      <Plan width={4300}>
        <path d="M0 560C300 530 620 566 960 552C1340 534 1700 528 2100 552C2420 570 2660 566 2900 590C3060 606 3160 640 3260 700V900H0Z" fill="var(--dune-3)" />
        <Baobab x={1130} y={560} s={0.62} color="var(--dune-3)" variant={1} />
        <Baobab x={1560} y={552} s={0.34} color="var(--dune-3)" />
        <Baobab x={1840} y={548} s={0.46} color="var(--dune-3)" variant={1} />
        <Baobab x={2230} y={566} s={0.36} color="var(--dune-3)" />
        {/* Pirogue peinte */}
        <g transform="translate(3960 572) scale(.42)">
          <g>
            <path d="M-60-60C10 10 120 26 290 26C450 26 570 6 690-84C664 6 586 66 440 70H150C40 66-24 18-60-60Z" fill="#0b5fd0" />
            <path d="M-42-34C40 20 130 36 290 36C448 36 560 16 668-52L656-28C566 40 448 54 290 54C134 54 36 36-26-14Z" fill="#ffb703" />
            <path d="M40 22l16 12 16-10 18 16 20-12 20 14 22-12 22 14 22-12 24 12 22-12 24 12 24-12 24 10 24-12 24 8 24-14 24 4 24-16" fill="none" stroke="#e0203f" strokeWidth="8" />
            <g fill="var(--color-nuit-900)">
              <path d="M160 26C158-24 166-58 182-64C198-58 206-24 202 26Z" /><circle cx="182" cy="-78" r="13" />
              <path d="M430 24C428-38 436-74 452-80C468-74 476-38 472 20Z" /><circle cx="452" cy="-95" r="13" />
            </g>
            <path d="M462-60L540 84" stroke="var(--color-nuit-900)" strokeWidth="6" strokeLinecap="round" />
          </g>
        </g>
      </Plan>

      {children}

      <Plan width={5800} className="sol">
        <defs>
          <linearGradient id="piste" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="var(--piste)" />
            <stop offset=".72" stopColor="var(--piste)" />
            <stop offset=".88" stopColor="var(--sable)" />
          </linearGradient>
        </defs>
        <path d={GRASS} stroke="var(--color-nuit-900)" strokeWidth="3" strokeLinecap="round" fill="none" />
        <path d="M0 664C500 640 900 668 1500 656C2200 642 2700 664 3300 654C3900 644 4300 664 4800 660C5200 656 5500 668 5800 664V900H0Z" fill="var(--color-nuit-900)" />
        <Baobab x={1500} y={672} s={1.15} color="var(--color-nuit-900)" variant={1} />
        <g className="arbre-thies"><Baobab x={3430} y={672} s={0.8} color="var(--color-nuit-900)" /></g>
        <Baobab x={2300} y={668} s={0.62} color="var(--color-nuit-900)" variant={1} />
        <Baobab x={4770} y={670} s={0.8} color="var(--color-nuit-900)" variant={1} />
        <Palm x={5600} y={690} s={0.58} flip color="var(--color-nuit-900)" />
        <Palm x={5730} y={690} s={0.72} color="var(--color-nuit-900)" />
        <path d="M0 700H5800V714H0Z" fill="url(#piste)" />
      </Plan>
      {car && <CarRapide className="car" />}
    </div>
  );
}

/** Grande image d'en-tête : photo du client si elle existe, sinon le paysage, avec un panneau posé sur le sol. */
export function Etape({
  place,
  photo,
  car,
  title,
  className,
  children,
}: {
  place: number;
  photo?: { src: string; alt: string } | null;
  car?: boolean;
  title: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("etape", photo && "avec-photo", className)} style={{ "--p": place } as CSSProperties}>
      {photo ? (
        <div className="panorama photo">
          <Image src={photo.src} alt={photo.alt} fill sizes="100vw" className="object-cover" />
          <div className="voile" />
        </div>
      ) : (
        <Panorama car={car}><div className="mot">{title}</div></Panorama>
      )}
      <div className="panneau">
        {/* Sur une photo, le nom se pose en bas pour ne pas cacher la maison. */}
        {photo && <div className="container-page pb-4 lg:pb-6">{title}</div>}
        {children}
      </div>
    </div>
  );
}
