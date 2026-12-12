import { cn } from "@/lib/format";

/** Frise reprise des peintures de cars rapides et de pirogues : signature graphique du site. */
export function Frise({ className }: { className?: string }) {
  return (
    <svg aria-hidden className={cn("block h-7 w-full", className)}>
      <defs>
        <pattern id="frise" width="112" height="28" patternUnits="userSpaceOnUse">
          <rect width="112" height="28" fill="#14558f" />
          <path d="M0 0H56L28 28Z" fill="#ffb01f" />
          <path d="M14 0H42L28 14Z" fill="#c2263f" />
          <path d="M56 28H112L84 0Z" fill="#c2263f" />
          <path d="M70 28H98L84 14Z" fill="#fff1d6" />
        </pattern>
      </defs>
      <rect width="100%" height="28" fill="url(#frise)" />
    </svg>
  );
}
