import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/format";
import type { BookingStatus } from "@/lib/types";
import type { OccupancySource } from "@/lib/engine";

export const STATUS_LABEL: Record<BookingStatus, string> = {
  pending_payment: "À encaisser",
  confirmed: "Confirmée",
  cancelled: "Annulée",
  expired: "Expirée",
};

const STATUS_TONE: Record<BookingStatus, string> = {
  pending_payment: "bg-soleil-400/50 text-nuit-900",
  confirmed: "bg-atlantic-500/15 text-atlantic-700",
  cancelled: "bg-red-100 text-red-800",
  expired: "bg-lin-200 text-ink-700",
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  return <span className={cn("inline-block rounded-xs px-2 py-0.5 text-sm font-medium whitespace-nowrap", STATUS_TONE[status])}>{STATUS_LABEL[status]}</span>;
}

/** Une couleur par provenance, la même partout. */
export const SOURCE_STYLE: Record<OccupancySource | "pending", { label: string; className: string }> = {
  booking: { label: "Site", className: "bg-marine-500 text-white" },
  pending: { label: "À encaisser", className: "bg-soleil-400 text-nuit-900" },
  airbnb: { label: "Airbnb", className: "bg-[#c93a55] text-white" },
  booking_com: { label: "Booking", className: "bg-[#2a74c4] text-white" },
  abritel: { label: "Abritel", className: "bg-[#1d756c] text-white" },
  other: { label: "Autre", className: "bg-[#6d5a8c] text-white" },
  block: { label: "Bloqué", className: "bg-lin-300 text-ink-900" },
};

export function SourceTag({ source }: { source: OccupancySource | "pending" }) {
  const s = SOURCE_STYLE[source];
  return (
    <span className="inline-flex items-center gap-1.5 text-sm whitespace-nowrap text-ink-700">
      <span className={cn("size-2.5 rounded-full", s.className)} aria-hidden /> {s.label}
    </span>
  );
}

export function PageTitle({ children, intro, actions }: { children: ReactNode; intro?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div>
        <h1 className="text-4xl lg:text-5xl">{children}</h1>
        {intro && <p className="mt-2 max-w-2xl text-ink-700">{intro}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Section({ title, aside, children, className }: { title?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={className}>
      {title && (
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="font-sans text-lg font-semibold tracking-normal text-ink-900">{title}</h2>
          {aside && <div className="text-sm text-ink-700">{aside}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="card px-5 py-6 text-ink-700">{children}</p>;
}

/** Onglets par lien : l'onglet ouvert est dans l'adresse de la page. */
export function Tabs({ items, label }: { items: { href: string; label: string; active: boolean; count?: number }[]; label: string }) {
  return (
    <nav aria-label={label} className="-mx-4 mb-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex min-w-max gap-6 border-b border-ink-900/15">
        {items.map((i) => (
          <li key={i.href}>
            <Link
              href={i.href}
              aria-current={i.active ? "page" : undefined}
              className={cn("-mb-px flex items-center gap-2 border-b-2 py-3 whitespace-nowrap", i.active ? "border-marine-500 font-semibold text-marine-500" : "border-transparent text-ink-700 hover:text-ink-900")}
            >
              {i.label}
              {i.count ? <span className="text-sm font-normal text-ink-500 tabular-nums">{i.count}</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Field({ label, hint, id, name, defaultValue, type = "text", className, ...rest }: {
  label: string;
  hint?: ReactNode;
  id?: string;
  name: string;
  defaultValue?: string | number | null;
  type?: string;
  className?: string;
} & Omit<React.ComponentProps<"input">, "defaultValue">) {
  const inputId = id ?? name;
  return (
    <div className={className}>
      <label htmlFor={inputId} className="field-label">{label}</label>
      <input id={inputId} name={name} type={type} defaultValue={defaultValue ?? ""} aria-describedby={hint ? `${inputId}-aide` : undefined} className="field" {...rest} />
      {hint && <p id={`${inputId}-aide`} className="mt-1 text-sm text-ink-500">{hint}</p>}
    </div>
  );
}

export function TextArea({ label, hint, id, name, defaultValue, rows = 4, className }: { label: string; hint?: ReactNode; id?: string; name: string; defaultValue?: string | null; rows?: number; className?: string }) {
  const inputId = id ?? name;
  return (
    <div className={className}>
      <label htmlFor={inputId} className="field-label">{label}</label>
      <textarea id={inputId} name={name} rows={rows} defaultValue={defaultValue ?? ""} aria-describedby={hint ? `${inputId}-aide` : undefined} className="field" />
      {hint && <p id={`${inputId}-aide`} className="mt-1 text-sm text-ink-500">{hint}</p>}
    </div>
  );
}
