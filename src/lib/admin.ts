/** Petites aides d'affichage du tableau de bord. */
import type { Catalog } from "@/lib/data/catalog";
import { isStay, type Occupancy, type OccupancySource } from "@/lib/engine";
import { formatDate, t } from "@/lib/format";
import type { Booking, ISODate, Property, Unit } from "@/lib/types";

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;
export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** « mar. 15 déc. » */
export const shortDate = (d: ISODate) => formatDate(d, "fr", { weekday: "short", day: "numeric", month: "short" });
/** « 15 déc. » */
export const dayMonth = (d: ISODate) => formatDate(d, "fr", { day: "numeric", month: "short" });

export function unitInfo(catalog: Catalog, unitId: string): { unit?: Unit; property?: Property; name: string; label: string } {
  const unit = catalog.units.find((u) => u.id === unitId);
  const property = catalog.properties.find((p) => p.id === unit?.property_id);
  const name = unit ? t(unit.name, "fr") : "—";
  return { unit, property, name, label: property ? `${property.city}, ${name}` : name };
}

export interface Stay {
  key: string;
  source: OccupancySource;
  unit_id: string;
  start: ISODate;
  end: ISODate;
  /** Absent pour Airbnb, Booking et Abritel : iCal ne donne que les dates. */
  booking?: Booking;
}

/** Séjours (site confirmé + plateformes), sans les blocages ni les demandes non payées. */
export function toStays(occupancies: Occupancy[], bookings: Booking[]): Stay[] {
  const byId = new Map(bookings.map((b) => [b.id, b]));
  return occupancies
    .filter(isStay)
    .map((o) => ({ key: `${o.source}-${o.ref_id}`, source: o.source, unit_id: o.unit_id, start: o.start_date, end: o.end_date, booking: o.source === "booking" ? byId.get(o.ref_id ?? "") : undefined }))
    .filter((s) => s.source !== "booking" || s.booking?.status === "confirmed")
    .sort((a, b) => a.start.localeCompare(b.start));
}

/** « 5 h », « 2 jours », ou null si le délai est passé. */
export function timeLeft(expiresAt: string | null, now = Date.now()): string | null {
  if (!expiresAt) return null;
  const hours = Math.floor((new Date(expiresAt).getTime() - now) / 3_600_000);
  if (hours < 0) return null;
  if (hours < 1) return "moins d'une heure";
  return hours < 48 ? `${hours} h` : `${Math.floor(hours / 24)} jours`;
}

export function timeAgo(date: string, now = Date.now()): string {
  const min = Math.max(0, Math.round((now - new Date(date).getTime()) / 60_000));
  if (min < 60) return `il y a ${min} min`;
  const h = Math.round(min / 60);
  return h < 48 ? `il y a ${h} h` : `il y a ${Math.round(h / 24)} jours`;
}
