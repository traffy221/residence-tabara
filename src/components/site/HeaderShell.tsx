"use client";

import { type ReactNode, useEffect, useState } from "react";

/** En-tête collant : transparent en haut d'une page illustrée (voir globals.css), plein dès qu'on descend. */
export function HeaderShell({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(scrollY > 40);
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, []);
  return (
    <header data-scrolled={scrolled} className="entete sticky top-0 z-40">
      {children}
    </header>
  );
}
