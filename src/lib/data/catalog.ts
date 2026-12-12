import "server-only";
/** Lectures publiques : catalogue, occupation (sans données personnelles), réglages. */
import { cache } from "react";
import { isDemoMode, env } from "@/lib/env";
import { bookingsToOccupancy, type Occupancy, type OccupancySource } from "@/lib/engine";
import { createServiceClient } from "@/lib/supabase/server";
import type { BankDetails, CalendarSource, ISODate, Media, Property, Rate, Unit, UnitCombination } from "@/lib/types";
import { demo } from "./demo-store";

export interface Catalog {
  properties: Property[];
  /** Toutes les unités (y compris inactives : leurs chambres comptent pour les conflits). */
  units: Unit[];
  combinations: UnitCombination[];
  rates: Rate[];
}

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

export const getCatalog = cache(async (): Promise<Catalog> => {
  if (isDemoMode) {
    const s = demo();
    return { properties: s.properties, units: s.units, combinations: s.combinations, rates: s.rates };
  }
  const db = createServiceClient();
  const [properties, units, combinations, rates] = await Promise.all([
    db.from("properties").select("*").order("sort_order"),
    db.from("units").select("*").order("sort_order"),
    db.from("unit_combinations").select("*"),
    db.from("rates").select("*"),
  ]);
  return {
    properties: check(properties) as Property[],
    units: check(units) as Unit[],
    combinations: check(combinations) as UnitCombination[],
    rates: check(rates) as Rate[],
  };
});

export async function getPublishedProperties(): Promise<Property[]> {
  return (await getCatalog()).properties.filter((p) => p.is_published);
}

export async function getPropertyBySlug(slug: string) {
  const catalog = await getCatalog();
  const property = catalog.properties.find((p) => p.slug === slug && p.is_published);
  if (!property) return null;
  const units = catalog.units.filter((u) => u.property_id === property.id && u.is_active);
  const unitIds = new Set(units.map((u) => u.id));
  return {
    property,
    units,
    rates: catalog.rates.filter((r) => unitIds.has(r.unit_id) && r.is_active),
  };
}

export const getMedia = cache(async (propertyId?: string): Promise<Media[]> => {
  if (isDemoMode) return demo().media.filter((m) => !propertyId || m.property_id === propertyId);
  let q = createServiceClient().from("media").select("*").order("sort_order");
  if (propertyId) q = q.eq("property_id", propertyId);
  return check(await q) as Media[];
});

export function mediaUrl(path: string): string {
  if (/^https?:\/\//.test(path) || path.startsWith("/")) return path;
  return `${env.supabaseUrl}/storage/v1/object/public/media/${path}`;
}

const SOURCE_MAP: Record<CalendarSource, OccupancySource> = {
  airbnb: "airbnb",
  booking: "booking_com",
  abritel: "abritel",
  other: "other",
};

/**
 * Occupation d'une propriété (ou de toutes) sur [from, to).
 * `withLabels` ajoute des libellés (référence…) : réservé au dashboard.
 */
export async function getOccupancy(
  propertyId: string | null,
  from: ISODate,
  to: ISODate,
): Promise<Occupancy[]> {
  const catalog = await getCatalog();
  const unitIds = new Set(
    catalog.units.filter((u) => !propertyId || u.property_id === propertyId).map((u) => u.id),
  );
  const inRange = (s: string, e: string) => s < to && e > from;

  if (isDemoMode) {
    const s = demo();
    const activeCalendars = new Map(s.calendars.filter((c) => c.is_active).map((c) => [c.id, c]));
    return [
      ...bookingsToOccupancy(
        s.bookings.filter((b) => unitIds.has(b.unit_id) && inRange(b.check_in, b.check_out)),
      ),
      ...s.blocks
        .filter((b) => unitIds.has(b.unit_id) && inRange(b.start_date, b.end_date))
        .map((b) => ({ unit_id: b.unit_id, start_date: b.start_date, end_date: b.end_date, source: "block" as const, ref_id: b.id, label: b.reason ?? undefined })),
      ...s.events
        .filter((e) => unitIds.has(e.unit_id) && activeCalendars.has(e.calendar_id) && inRange(e.start_date, e.end_date))
        .map((e) => ({
          unit_id: e.unit_id,
          start_date: e.start_date,
          end_date: e.end_date,
          source: SOURCE_MAP[activeCalendars.get(e.calendar_id)!.source],
          ref_id: e.id,
          label: e.summary ?? undefined,
        })),
    ];
  }

  const db = createServiceClient();
  const ids = [...unitIds];
  const [bookings, blocks, events] = await Promise.all([
    db
      .from("bookings")
      .select("id, unit_id, check_in, check_out, status, expires_at, reference")
      .in("unit_id", ids)
      .in("status", ["pending_payment", "confirmed"])
      .lt("check_in", to)
      .gt("check_out", from),
    db.from("blocks").select("*").in("unit_id", ids).lt("start_date", to).gt("end_date", from),
    db
      .from("external_events")
      .select("*, external_calendars!inner(source, is_active)")
      .in("unit_id", ids)
      .eq("external_calendars.is_active", true)
      .lt("start_date", to)
      .gt("end_date", from),
  ]);
  type EventRow = { id: string; unit_id: string; start_date: string; end_date: string; summary: string | null; external_calendars: { source: CalendarSource } };
  return [
    ...bookingsToOccupancy(check(bookings) ?? []),
    ...(check(blocks) as { id: string; unit_id: string; start_date: string; end_date: string; reason: string | null }[]).map((b) => ({
      unit_id: b.unit_id,
      start_date: b.start_date,
      end_date: b.end_date,
      source: "block" as const,
      ref_id: b.id,
      label: b.reason ?? undefined,
    })),
    ...(check(events) as EventRow[]).map((e) => ({
      unit_id: e.unit_id,
      start_date: e.start_date,
      end_date: e.end_date,
      source: SOURCE_MAP[e.external_calendars.source],
      ref_id: e.id,
      label: e.summary ?? undefined,
    })),
  ];
}

export async function getSetting<T>(key: string): Promise<T | null> {
  if (isDemoMode) return (demo().settings.get(key)?.value as T) ?? null;
  const res = await createServiceClient().from("site_settings").select("value").eq("key", key).maybeSingle();
  return (check(res)?.value as T) ?? null;
}

export async function getWhatsappNumber(): Promise<string> {
  const fromDb = await getSetting<string>("whatsapp").catch(() => null);
  return (fromDb || env.whatsapp || "").replace(/\D/g, "");
}

export async function getBankDetails(): Promise<BankDetails | null> {
  return getSetting<BankDetails>("bank_details");
}

export async function getPendingExpiryHours(): Promise<number> {
  const v = await getSetting<number>("pending_expiry_hours");
  return typeof v === "number" && v > 0 ? v : 48;
}
