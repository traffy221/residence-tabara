"use client";

import { Menu, X } from "lucide-react";
import { type ReactNode, useRef } from "react";

/** Menu plein écran. `<dialog>` gère le focus et la touche Échap ; choisir un lien le referme. */
export function MobileMenu({ label, closeLabel, children }: { label: string; closeLabel: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} aria-label={label} className="flex size-11 items-center justify-center lg:hidden">
        <Menu className="size-6" aria-hidden />
      </button>
      <dialog
        ref={ref}
        aria-label={label}
        onClick={(e) => { if ((e.target as HTMLElement).closest("a")) ref.current?.close(); }}
        className="m-0 h-dvh max-h-none w-full max-w-none bg-nuit-900 text-creme"
      >
        <div className="flex min-h-full flex-col">
          <div className="flex h-20 shrink-0 items-center justify-between px-4 sm:px-8">
            <span className="font-display text-[1.7rem] leading-none">Résidence Tabara</span>
            <button type="button" onClick={() => ref.current?.close()} aria-label={closeLabel} className="flex size-11 items-center justify-center">
              <X className="size-6" aria-hidden />
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}
