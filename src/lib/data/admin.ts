import "server-only";
/**
 * Accès données du dashboard. En production, toutes les requêtes passent par le client
 * de session (RLS : is_admin()). En démo locale, par le stockage en mémoire.
 */
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { isDemoAdminOpen, isDemoMode } from "@/lib/env";
import { createSessionClient } from "@/lib/supabase/server";
import type {
  BankDetails,
  Block,
  Booking,
  BookingStatus,
  CalendarSource,
  ExternalCalendar,
  Media,
  Property,
  Rate,
  Unit,
} from "@/lib/types";
import { demo, demoId } from "./demo-store";

type SessionClient = Awaited<ReturnType<typeof createSessionClient>>;
export interface AdminSession {
  email: string;
  userId: string | null;
  db: SessionClient | null; // null = démo
}

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

/** Garde d'accès : redirige vers /admin/login si non connecté ou non gérant. */
export const requireAdmin = cache(async (): Promise<AdminSession> => {
  await connection(); // jamais de pré-rendu statique pour le dashboard
  if (isDemoMode) {
    if (isDemoAdminOpen) return { email: "demo@local", userId: null, db: null };
    redirect("/admin/login?error=config");
  }
  const db = await createSessionClient();
  const { data } = await db.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect("/admin/login");
  const { data: isAdmin } = await db.rpc("is_admin");
  if (!isAdmin) redirect("/admin/login?error=forbidden");
  return { email: String(claims.email ?? ""), userId: claims.sub, db };
});

// ---------------------------------------------------------------------------
// Réservations
// ---------------------------------------------------------------------------
export async function listBookings(filter: { status?: BookingStatus | "all"; from?: string } = {}): Promise<Booking[]> {
  const { db } = await requireAdmin();
  if (!db) {
    return demo()
      .bookings.filter((b) => !filter.status || filter.status === "all" || b.status === filter.status)
      .filter((b) => !filter.from || b.check_out >= filter.from)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  let q = db.from("bookings").select("*").order("created_at", { ascending: false }).limit(500);
  if (filter.status && filter.status !== "all") q = q.eq("status", filter.status);
  if (filter.from) q = q.gte("check_out", filter.from);
  return check(await q) as Booking[];
}

export async function getBooking(id: string): Promise<Booking | null> {
  const { db } = await requireAdmin();
  if (!db) return demo().bookings.find((b) => b.id === id) ?? null;
  return (check(await db.from("bookings").select("*").eq("id", id).maybeSingle()) as Booking) ?? null;
}

/** Transitions autorisées depuis le dashboard. */
const TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  pending_payment: ["confirmed", "cancelled"],
  confirmed: ["cancelled"],
  expired: ["confirmed", "cancelled"], // virement arrivé en retard : le gérant peut confirmer (dates revérifiées)
  cancelled: [],
};

export function canTransition(from: BookingStatus, to: BookingStatus) {
  return TRANSITIONS[from].includes(to);
}

export async function setBookingStatus(id: string, status: BookingStatus, reason?: string): Promise<Booking> {
  const { db } = await requireAdmin();
  const now = new Date().toISOString();
  const patch: Partial<Booking> = { status };
  if (status === "confirmed") patch.paid_at = now;
  if (status === "cancelled") {
    patch.cancelled_at = now;
    patch.cancel_reason = reason || null;
  }
  if (!db) {
    const b = demo().bookings.find((x) => x.id === id);
    if (!b) throw new Error("Réservation introuvable");
    if (!canTransition(b.status, status)) throw new Error("Transition impossible");
    Object.assign(b, patch);
    return b;
  }
  const current = check(await db.from("bookings").select("status").eq("id", id).single()) as { status: BookingStatus };
  if (!canTransition(current.status, status)) throw new Error("Transition impossible");
  return check(await db.from("bookings").update(patch).eq("id", id).select("*").single()) as Booking;
}

/** Repousse la date limite de paiement d'une demande en attente. */
export async function setBookingExpiry(id: string, expires_at: string) {
  const { db } = await requireAdmin();
  if (!db) {
    const b = demo().bookings.find((x) => x.id === id && x.status === "pending_payment");
    if (b) b.expires_at = expires_at;
    return;
  }
  check(await db.from("bookings").update({ expires_at }).eq("id", id).eq("status", "pending_payment"));
}

export async function updateBookingNotes(id: string, admin_notes: string) {
  const { db } = await requireAdmin();
  if (!db) {
    const b = demo().bookings.find((x) => x.id === id);
    if (b) b.admin_notes = admin_notes;
    return;
  }
  check(await db.from("bookings").update({ admin_notes }).eq("id", id));
}

// ---------------------------------------------------------------------------
// Blocages
// ---------------------------------------------------------------------------
export async function listBlocks(): Promise<Block[]> {
  const { db } = await requireAdmin();
  if (!db) return [...demo().blocks].sort((a, b) => a.start_date.localeCompare(b.start_date));
  return check(await db.from("blocks").select("*").order("start_date")) as Block[];
}

export async function createBlock(input: Omit<Block, "id" | "created_at">) {
  const { db, userId } = await requireAdmin();
  if (!db) {
    demo().blocks.push({ ...input, id: demoId(), created_at: new Date().toISOString() });
    return;
  }
  check(await db.from("blocks").insert({ ...input, created_by: userId }));
}

export async function deleteBlock(id: string) {
  const { db } = await requireAdmin();
  if (!db) {
    const s = demo();
    s.blocks = s.blocks.filter((b) => b.id !== id);
    return;
  }
  check(await db.from("blocks").delete().eq("id", id));
}

// ---------------------------------------------------------------------------
// Tarifs
// ---------------------------------------------------------------------------
export async function upsertRate(rate: Omit<Rate, "id"> & { id?: string }) {
  const { db } = await requireAdmin();
  if (!db) {
    const s = demo();
    if (rate.id) {
      const r = s.rates.find((x) => x.id === rate.id);
      if (r) Object.assign(r, rate);
    } else s.rates.push({ ...rate, id: demoId() });
    return;
  }
  if (rate.id) check(await db.from("rates").update(rate).eq("id", rate.id));
  else check(await db.from("rates").insert(rate));
}

export async function deleteRate(id: string) {
  const { db } = await requireAdmin();
  if (!db) {
    const s = demo();
    s.rates = s.rates.filter((r) => r.id !== id);
    return;
  }
  check(await db.from("rates").delete().eq("id", id));
}

// ---------------------------------------------------------------------------
// Calendriers externes
// ---------------------------------------------------------------------------
export async function listCalendars(): Promise<ExternalCalendar[]> {
  const { db } = await requireAdmin();
  if (!db) return demo().calendars;
  return check(await db.from("external_calendars").select("*").order("created_at")) as ExternalCalendar[];
}

export async function createCalendar(input: { unit_id: string; source: CalendarSource; url: string }) {
  const { db } = await requireAdmin();
  if (!db) {
    demo().calendars.push({ ...input, id: demoId(), is_active: true, last_synced_at: null, last_status: null, last_error: null });
    return;
  }
  check(await db.from("external_calendars").insert(input));
}

export async function setCalendarActive(id: string, is_active: boolean) {
  const { db } = await requireAdmin();
  if (!db) {
    const c = demo().calendars.find((x) => x.id === id);
    if (c) c.is_active = is_active;
    return;
  }
  check(await db.from("external_calendars").update({ is_active }).eq("id", id));
}

export async function deleteCalendar(id: string) {
  const { db } = await requireAdmin();
  if (!db) {
    const s = demo();
    s.calendars = s.calendars.filter((c) => c.id !== id);
    s.events = s.events.filter((e) => e.calendar_id !== id);
    return;
  }
  check(await db.from("external_calendars").delete().eq("id", id));
}

// ---------------------------------------------------------------------------
// Contenus
// ---------------------------------------------------------------------------
export async function updateProperty(id: string, patch: Partial<Omit<Property, "id">>) {
  const { db } = await requireAdmin();
  if (!db) {
    const p = demo().properties.find((x) => x.id === id);
    if (p) Object.assign(p, patch);
    return;
  }
  check(await db.from("properties").update(patch).eq("id", id));
}

export async function updateUnit(id: string, patch: Partial<Omit<Unit, "id" | "property_id" | "kind" | "ical_token">>) {
  const { db } = await requireAdmin();
  if (!db) {
    const u = demo().units.find((x) => x.id === id);
    if (u) Object.assign(u, patch);
    return;
  }
  check(await db.from("units").update(patch).eq("id", id));
}

export async function getAdminSettings(): Promise<{ bank: BankDetails; whatsapp: string; expiryHours: number }> {
  const { db } = await requireAdmin();
  let map: Record<string, unknown>;
  if (!db) map = Object.fromEntries([...demo().settings].map(([k, v]) => [k, v.value]));
  else {
    const rows = check(await db.from("site_settings").select("key, value")) as { key: string; value: unknown }[];
    map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  }
  return {
    bank: (map.bank_details as BankDetails) ?? {},
    whatsapp: (map.whatsapp as string) ?? "",
    expiryHours: (map.pending_expiry_hours as number) ?? 48,
  };
}

export async function setSetting(key: "bank_details" | "whatsapp" | "pending_expiry_hours", value: unknown) {
  const { db } = await requireAdmin();
  const is_public = key === "whatsapp";
  if (!db) {
    demo().settings.set(key, { value, is_public });
    return;
  }
  check(await db.from("site_settings").upsert({ key, value, is_public }));
}

// ---------------------------------------------------------------------------
// Médias (bucket Storage « media »)
// ---------------------------------------------------------------------------
export async function addMedia(propertyId: string, file: File, alt: { fr: string; en: string }) {
  const { db } = await requireAdmin();
  if (!db) throw new Error("L'envoi de photos nécessite Supabase (indisponible en mode démo).");
  const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${propertyId}/${crypto.randomUUID()}.${ext}`;
  const up = await db.storage.from("media").upload(path, file, { contentType: file.type, upsert: false });
  if (up.error) throw new Error(up.error.message);
  const existing = check(await db.from("media").select("sort_order").eq("property_id", propertyId)) as { sort_order: number }[];
  const sort_order = existing.reduce((m, r) => Math.max(m, r.sort_order), 0) + 1;
  check(await db.from("media").insert({ property_id: propertyId, storage_path: path, alt, sort_order }));
}

export async function deleteMedia(id: string) {
  const { db } = await requireAdmin();
  if (!db) return;
  const m = check(await db.from("media").select("*").eq("id", id).single()) as Media;
  await db.storage.from("media").remove([m.storage_path]);
  check(await db.from("media").delete().eq("id", id));
}

export async function moveMedia(id: string, direction: -1 | 1) {
  const { db } = await requireAdmin();
  if (!db) return;
  const m = check(await db.from("media").select("*").eq("id", id).single()) as Media;
  const all = check(await db.from("media").select("*").eq("property_id", m.property_id).order("sort_order")) as Media[];
  const i = all.findIndex((x) => x.id === id);
  const j = i + direction;
  if (j < 0 || j >= all.length) return;
  await Promise.all([
    db.from("media").update({ sort_order: all[j].sort_order }).eq("id", all[i].id),
    db.from("media").update({ sort_order: all[i].sort_order }).eq("id", all[j].id),
  ]);
}
