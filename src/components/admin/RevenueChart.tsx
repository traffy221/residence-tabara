"use client";

import { useState } from "react";
import { capitalize, plural } from "@/lib/admin";
import type { MonthRevenue } from "@/lib/engine";
import { cn, formatDate, formatXOF } from "@/lib/format";

const monthName = (m: string, month: "long" | "short" | "narrow") => formatDate(`${m}-15`, "fr", { month });

/** Revenu par mois. Survoler, toucher ou atteindre une barre au clavier montre son détail. */
export function RevenueChart({ months, current }: { months: MonthRevenue[]; current: string | null }) {
  const peak = Math.max(...months.map((m) => m.amount));
  const [active, setActive] = useState(() => current ?? months.find((m) => m.amount === peak)?.month ?? months[0].month);
  // Échelle ronde : premier palier au-dessus du plus grand mois.
  const unit = 10 ** Math.floor(Math.log10(Math.max(peak, 1)));
  const top = peak ? ([1, 1.5, 2, 3, 4, 5, 6, 8, 10].find((k) => k * unit >= peak) ?? 10) * unit : 100_000;
  const shown = months.find((m) => m.month === active)!;
  return (
    <figure className="card p-5 sm:p-6">
      <figcaption aria-live="polite" className="mb-6">
        <span className="block text-ink-700">{capitalize(monthName(shown.month, "long"))}</span>
        <span className="block text-2xl font-semibold tabular-nums">{formatXOF(shown.amount)}</span>
        <span className="block text-ink-700">{shown.bookings ? `${plural(shown.bookings, "réservation")}, ${plural(shown.nights, "nuit")}` : "Aucune réservation"}</span>
      </figcaption>
      <div className="relative h-56 pr-14">
        {[1, 0.5, 0].map((f) => (
          <div key={f} className={cn("absolute inset-x-0 border-t", f ? "border-ink-900/10" : "border-ink-900/30")} style={{ bottom: `${f * 100}%` }}>
            <span className="absolute right-0 -translate-y-1/2 bg-white pl-2 text-sm text-ink-500 tabular-nums">{new Intl.NumberFormat("fr-FR", { notation: "compact" }).format(top * f)}</span>
          </div>
        ))}
        <div className="relative grid h-full grid-cols-12">
          {months.map((m) => (
            <button
              key={m.month}
              type="button"
              onMouseEnter={() => setActive(m.month)}
              onFocus={() => setActive(m.month)}
              onClick={() => setActive(m.month)}
              aria-label={`${monthName(m.month, "long")} : ${formatXOF(m.amount)}`}
              className="flex h-full items-end justify-center"
            >
              <span className={cn("w-3/5 max-w-9 rounded-t-[4px]", m.month === active ? "bg-marine-500" : "bg-marine-400/60")} style={{ height: `${(m.amount / top) * 100}%` }} />
            </button>
          ))}
        </div>
      </div>
      <div className="mt-2 grid grid-cols-12 pr-14 text-center text-sm text-ink-700" aria-hidden>
        {months.map((m) => (
          <span key={m.month} className={cn(m.month === active && "font-semibold text-ink-900")}>
            <span className="sm:hidden">{monthName(m.month, "narrow")}</span>
            <span className="hidden sm:inline">{monthName(m.month, "short")}</span>
          </span>
        ))}
      </div>
    </figure>
  );
}
