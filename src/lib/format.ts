import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Locale, Localized } from "@/lib/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** 18000 → « 18 000 FCFA » */
export function formatXOF(amount: number, locale: string = "fr"): string {
  const n = new Intl.NumberFormat(locale === "en" ? "en-US" : "fr-FR", { maximumFractionDigits: 0 }).format(amount);
  return `${n.replace(/ | /g, " ")} FCFA`;
}

export function t(value: Localized | null | undefined, locale: string): string {
  if (!value) return "";
  return value[locale as Locale] ?? value.fr ?? value.en ?? "";
}

/** « 2027-03-04 » → « jeu. 4 mars 2027 » */
export function formatDate(date: string, locale: string, opts: Intl.DateTimeFormatOptions = { dateStyle: "medium" }): string {
  const d = date.length === 10 ? new Date(`${date}T12:00:00Z`) : new Date(date);
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "fr-FR", { timeZone: "Africa/Dakar", ...opts }).format(d);
}

export function formatTime(time: string | null): string {
  return time ? time.slice(0, 5).replace(":", "h") : "";
}

export function whatsappLink(number: string, text?: string): string {
  const n = number.replace(/\D/g, "");
  const q = text ? `?text=${encodeURIComponent(text)}` : "";
  return n ? `https://wa.me/${n}${q}` : `https://wa.me/${q}`;
}

/** Coupe proprement au dernier mot entier (meta description). */
export function truncate(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:.\-—]+$/, "")}…`;
}

/** Capacité d'une maison : sa plus grande formule, ou toutes ses chambres ensemble. */
export function capacityOf(units: { kind: string; max_guests: number }[]): number {
  const rooms = units.filter((u) => u.kind === "room").reduce((sum, u) => sum + u.max_guests, 0);
  return Math.max(rooms, ...units.map((u) => u.max_guests));
}
