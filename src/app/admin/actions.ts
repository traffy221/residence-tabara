"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import * as admin from "@/lib/data/admin";
import { createBooking, BookingCreationError, type BookingError } from "@/lib/data/bookings";
import { getCatalog, getOccupancy, getPendingExpiryHours } from "@/lib/data/catalog";
import { sendBookingRequestEmails, sendBookingStatusEmail } from "@/lib/email/send";
import { buildRoomIndex, isAvailable, isISODate, quote } from "@/lib/engine";
import { isDemoMode } from "@/lib/env";
import { syncAllCalendars } from "@/lib/ical/sync";
import { createSessionClient } from "@/lib/supabase/server";
import type { Booking, BookingStatus, CalendarSource, RatePeriod } from "@/lib/types";

export interface ActionState {
  ok?: boolean;
  error?: string;
  message?: string;
}

function refreshPublic() {
  // Les pages vitrines sont en ISR : on les régénère après une modification.
  revalidatePath("/", "layout");
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const optStr = (fd: FormData, k: string) => str(fd, k) || null;

// ---------------------------------------------------------------------------
// Authentification
// ---------------------------------------------------------------------------
export async function signInAction(_: ActionState, fd: FormData): Promise<ActionState> {
  if (isDemoMode) return { error: "Supabase n'est pas configuré (mode démo)." };
  const email = str(fd, "email");
  const password = str(fd, "password");
  const supabase = await createSessionClient();
  if (!password) {
    const origin = process.env.NEXT_PUBLIC_SITE_URL ?? "";
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, emailRedirectTo: `${origin}/admin/auth/callback` },
    });
    return error ? { error: "Envoi du lien impossible." } : { ok: true, message: "Lien de connexion envoyé par email." };
  }
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "Email ou mot de passe incorrect." };
  redirect("/admin");
}

export async function signOutAction() {
  if (!isDemoMode) await (await createSessionClient()).auth.signOut();
  redirect("/admin/login");
}

// ---------------------------------------------------------------------------
// Réservations
// ---------------------------------------------------------------------------
/** Les dates de cette réservation sont-elles toujours libres (elle-même exclue) ? */
async function datesStillFree(b: Booking): Promise<boolean> {
  const catalog = await getCatalog();
  const occ = (await getOccupancy(b.property_id, b.check_in, b.check_out)).filter((o) => o.ref_id !== b.id);
  return isAvailable(b.unit_id, b.check_in, b.check_out, occ, buildRoomIndex(catalog.units, catalog.combinations));
}

export async function setBookingStatusAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await admin.requireAdmin();
  const id = str(fd, "id");
  const status = str(fd, "status") as BookingStatus;
  const reason = str(fd, "reason");
  const booking = await admin.getBooking(id);
  if (!booking) return { error: "Réservation introuvable." };
  if (!admin.canTransition(booking.status, status)) return { error: "Action impossible pour ce statut." };

  // Toujours revérifier que les dates sont libres : une demande échue libère ses dates dès `expires_at`,
  // même si le cron ne l'a pas encore passée en « expired ».
  if (status === "confirmed" && !(await datesStillFree(booking))) {
    return { error: "Ces dates ont été reprises entre-temps : impossible de confirmer." };
  }

  try {
    const updated = await admin.setBookingStatus(id, status, reason);
    // Pas de champ « notify » (bouton confirmer) = on prévient ; sinon la case cochée envoie « on ».
    if (!fd.has("notify") || fd.getAll("notify").includes("on")) {
      await sendBookingStatusEmail(updated, status === "confirmed" ? "confirmed" : "cancelled");
    }
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/admin", "layout");
  return { ok: true, message: status === "confirmed" ? "Réservation confirmée." : "Réservation annulée." };
}

export async function extendBookingAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await admin.requireAdmin();
  const booking = await admin.getBooking(str(fd, "id"));
  if (booking?.status !== "pending_payment") return { error: "Cette demande n'est plus en attente." };
  // Délai déjà passé : les dates ont pu être reprises.
  if (!(await datesStillFree(booking))) return { error: "Ces dates ont été reprises entre-temps." };
  const base = Math.max(Date.now(), new Date(booking.expires_at ?? 0).getTime());
  await admin.setBookingExpiry(booking.id, new Date(base + 24 * 3_600_000).toISOString());
  revalidatePath("/admin", "layout");
  return { ok: true, message: "24 heures de plus accordées." };
}

const manualSchema = z.object({
  unit_id: z.string().min(1, "Choisissez une chambre ou une formule"),
  check_in: z.string().refine(isISODate, "Date d'arrivée invalide"),
  check_out: z.string().refine(isISODate, "Date de départ invalide"),
  guests: z.coerce.number().int().min(1, "Nombre de personnes invalide"),
  guest_name: z.string().trim().min(2, "Indiquez le nom du client").max(120),
  guest_phone: z.string().trim().min(6, "Indiquez un numéro de téléphone").max(40),
  guest_email: z.union([z.literal(""), z.email("Email invalide")]),
  total_amount: z.coerce.number("Montant invalide").int("Montant invalide").min(0, "Montant invalide"),
  locale: z.enum(["fr", "en"]),
  status: z.enum(["confirmed", "pending_payment"]),
  admin_notes: z.string().trim().max(2000),
});

const BOOKING_ERRORS: Record<BookingError, string> = {
  NOT_AVAILABLE: "Ces dates ne sont pas libres.",
  UNIT_NOT_FOUND: "Cette chambre n'est pas ouverte à la réservation.",
  INVALID_DATES: "Le départ doit être après l'arrivée.",
  PAST_DATES: "L'arrivée est déjà passée.",
  TOO_MANY_GUESTS: "Trop de personnes pour cette chambre ou cette formule.",
  UNKNOWN: "La réservation n'a pas pu être créée.",
};

/** Réservation prise par téléphone ou WhatsApp, saisie par le gérant. */
export async function createManualBookingAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await admin.requireAdmin();
  const parsed = manualSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { status, admin_notes, ...v } = parsed.data;
  if (v.check_out <= v.check_in) return { error: BOOKING_ERRORS.INVALID_DATES };
  const q = quote(v.unit_id, v.check_in, v.check_out, (await getCatalog()).rates);
  let booking: Booking;
  try {
    booking = await createBooking({
      ...v,
      message: null,
      // Montant convenu avec le client : le détail n'a de sens que s'il correspond au tarif.
      price_breakdown: q.ok && q.total === v.total_amount ? { lines: q.lines, nights: q.nights, capped_at: q.capped_at ?? null } : {},
      expiry_hours: await getPendingExpiryHours(),
    });
  } catch (e) {
    return { error: BOOKING_ERRORS[e instanceof BookingCreationError ? e.code : "UNKNOWN"] };
  }
  if (admin_notes) await admin.updateBookingNotes(booking.id, admin_notes);
  if (status === "confirmed") {
    const confirmed = await admin.setBookingStatus(booking.id, "confirmed");
    if (fd.has("notify")) await sendBookingStatusEmail(confirmed, "confirmed");
  } else if (fd.has("notify")) {
    await sendBookingRequestEmails(booking);
  }
  revalidatePath("/admin", "layout");
  redirect(`/admin/reservations/${booking.id}`);
}

export async function saveBookingNotesAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await admin.updateBookingNotes(str(fd, "id"), str(fd, "admin_notes"));
  revalidatePath("/admin/reservations");
  return { ok: true, message: "Note enregistrée." };
}

// ---------------------------------------------------------------------------
// Blocages
// ---------------------------------------------------------------------------
const blockSchema = z
  .object({
    unit_id: z.string().min(1),
    start_date: z.string().refine(isISODate, "Date de début invalide"),
    end_date: z.string().refine(isISODate, "Date de fin invalide"),
    reason: z.string().max(200).optional(),
  })
  .refine((v) => v.end_date > v.start_date, "La fin doit être après le début");

export async function createBlockAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = blockSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  await admin.requireAdmin();
  const { unit_id, start_date, end_date } = parsed.data;
  const catalog = await getCatalog();
  const stays = (await getOccupancy(null, start_date, end_date)).filter((o) => o.source !== "block");
  if (!isAvailable(unit_id, start_date, end_date, stays, buildRoomIndex(catalog.units, catalog.combinations))) {
    return { error: "Une réservation occupe déjà une partie de ces dates." };
  }
  await admin.createBlock({ ...parsed.data, reason: parsed.data.reason || null });
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Dates bloquées." };
}

export async function deleteBlockAction(fd: FormData) {
  await admin.deleteBlock(str(fd, "id"));
  revalidatePath("/admin", "layout");
}

// ---------------------------------------------------------------------------
// Tarifs
// ---------------------------------------------------------------------------
const rateSchema = z
  .object({
    id: z.string().optional(),
    unit_id: z.string().min(1),
    label: z.string().max(80).optional(),
    amount: z.coerce.number().int().positive("Montant invalide"),
    period: z.enum(["night", "week", "month"]),
    min_nights: z.coerce.number().int().min(1),
    max_nights: z.union([z.literal(""), z.coerce.number().int().min(1)]).optional(),
    valid_from: z.union([z.literal(""), z.string().refine(isISODate)]).optional(),
    valid_to: z.union([z.literal(""), z.string().refine(isISODate)]).optional(),
    priority: z.coerce.number().int().default(0),
    is_active: z.string().optional(),
  });

export async function saveRateAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = rateSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Champs invalides" };
  const v = parsed.data;
  const max = v.max_nights === "" || v.max_nights == null ? null : v.max_nights;
  if (max != null && max < v.min_nights) return { error: "Le nombre de nuits maximum est plus petit que le minimum." };
  if (v.valid_from && v.valid_to && v.valid_to < v.valid_from) return { error: "Période de validité incohérente." };
  await admin.upsertRate({
    id: v.id || undefined,
    unit_id: v.unit_id,
    label: v.label || null,
    amount: v.amount,
    period: v.period as RatePeriod,
    min_nights: v.min_nights,
    max_nights: max,
    valid_from: v.valid_from || null,
    valid_to: v.valid_to || null,
    priority: v.priority,
    is_active: v.is_active === "on",
  });
  refreshPublic();
  return { ok: true, message: "Tarif enregistré." };
}

export async function deleteRateAction(fd: FormData) {
  await admin.deleteRate(str(fd, "id"));
  refreshPublic();
}

// ---------------------------------------------------------------------------
// Calendriers iCal
// ---------------------------------------------------------------------------
export async function createCalendarAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const url = str(fd, "url");
  const source = str(fd, "source") as CalendarSource;
  if (!/^https:\/\//.test(url)) return { error: "Le lien iCal doit commencer par https://" };
  if (!["airbnb", "booking", "abritel", "other"].includes(source)) return { error: "Source invalide." };
  try {
    await admin.createCalendar({ unit_id: str(fd, "unit_id"), source, url });
  } catch (e) {
    return { error: (e as Error).message.includes("duplicate") ? "Ce lien existe déjà pour cette unité." : (e as Error).message };
  }
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Lien enregistré. Les dates arrivent à la prochaine mise à jour." };
}

export async function toggleCalendarAction(fd: FormData) {
  await admin.setCalendarActive(str(fd, "id"), str(fd, "active") === "true");
  revalidatePath("/admin", "layout");
}

export async function deleteCalendarAction(fd: FormData) {
  await admin.deleteCalendar(str(fd, "id"));
  revalidatePath("/admin", "layout");
}

export async function syncNowAction(): Promise<ActionState> {
  await admin.requireAdmin();
  const results = await syncAllCalendars();
  revalidatePath("/admin", "layout");
  const failed = results.filter((r) => !r.ok).length;
  return failed
    ? { error: `${failed} calendrier(s) en erreur sur ${results.length}. Voir le détail ci-dessous.` }
    : { ok: true, message: `${results.length} calendrier(s) synchronisé(s).` };
}

// ---------------------------------------------------------------------------
// Contenus & réglages
// ---------------------------------------------------------------------------
const time = (fd: FormData, k: string) => {
  const v = str(fd, k);
  return /^\d{2}:\d{2}$/.test(v) ? v : null;
};
const num = (fd: FormData, k: string) => {
  const v = str(fd, k).replace(",", ".");
  return v && Number.isFinite(Number(v)) ? Number(v) : null;
};

export async function savePropertyInfoAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await admin.updateProperty(str(fd, "id"), {
    name: str(fd, "name"),
    address: optStr(fd, "address"),
    postal_code: optStr(fd, "postal_code"),
    lat: num(fd, "lat"),
    lng: num(fd, "lng"),
    whatsapp: optStr(fd, "whatsapp")?.replace(/\D/g, "") || null,
    email: optStr(fd, "email"),
    check_in_from: time(fd, "check_in_from"),
    check_in_until: time(fd, "check_in_until"),
    check_out_from: time(fd, "check_out_from"),
    check_out_until: time(fd, "check_out_until"),
    is_published: fd.get("is_published") === "on",
  });
  refreshPublic();
  return { ok: true, message: "Informations enregistrées." };
}

export async function savePropertyTextsAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const texts = (l: "fr" | "en") => ({
    tagline: str(fd, `${l}_tagline`),
    description: str(fd, `${l}_description`),
    rules: str(fd, `${l}_rules`),
    extras: str(fd, `${l}_extras`),
    nearby: str(fd, `${l}_nearby`),
  });
  await admin.updateProperty(str(fd, "id"), { content: { fr: texts("fr"), en: texts("en") } });
  refreshPublic();
  return { ok: true, message: "Textes enregistrés." };
}

export async function savePropertyAmenitiesAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await admin.updateProperty(str(fd, "id"), { amenities: fd.getAll("amenities").map(String) });
  refreshPublic();
  return { ok: true, message: "Équipements enregistrés." };
}

export async function saveUnitAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const maxGuests = Number(str(fd, "max_guests"));
  if (!Number.isInteger(maxGuests) || maxGuests < 1) return { error: "Capacité invalide." };
  await admin.updateUnit(str(fd, "id"), {
    name: { fr: str(fd, "name_fr"), en: str(fd, "name_en") },
    bed_info: { fr: str(fd, "bed_fr"), en: str(fd, "bed_en") },
    description: { fr: str(fd, "desc_fr"), en: str(fd, "desc_en") },
    max_guests: maxGuests,
    is_active: fd.get("is_active") === "on",
  });
  refreshPublic();
  return { ok: true, message: "Enregistré." };
}

export async function saveSettingsAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const hours = Number(str(fd, "expiry_hours"));
  if (!Number.isInteger(hours) || hours < 1 || hours > 240) return { error: "Délai d'expiration invalide (1 à 240 h)." };
  await Promise.all([
    admin.setSetting("bank_details", {
      holder: optStr(fd, "holder"),
      bank: optStr(fd, "bank"),
      iban: optStr(fd, "iban"),
      rib: optStr(fd, "rib"),
      bic: optStr(fd, "bic"),
      note: optStr(fd, "note"),
    }),
    admin.setSetting("whatsapp", str(fd, "whatsapp").replace(/\D/g, "") || null),
    admin.setSetting("pending_expiry_hours", hours),
  ]);
  refreshPublic();
  return { ok: true, message: "Réglages enregistrés." };
}

export async function uploadMediaAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const file = fd.get("file");
  if (!(file instanceof File) || !file.size) return { error: "Choisissez une image." };
  if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type)) return { error: "Format accepté : JPG, PNG, WebP, AVIF." };
  if (file.size > 3.9 * 1024 * 1024) return { error: "Image trop lourde (4 Mo max) : réduisez-la avant envoi." };
  try {
    await admin.addMedia(str(fd, "property_id"), file, { fr: str(fd, "alt_fr"), en: str(fd, "alt_en") });
  } catch (e) {
    return { error: (e as Error).message };
  }
  refreshPublic();
  return { ok: true, message: "Photo ajoutée." };
}

export async function deleteMediaAction(fd: FormData) {
  await admin.deleteMedia(str(fd, "id"));
  refreshPublic();
}

export async function moveMediaAction(fd: FormData) {
  await admin.moveMedia(str(fd, "id"), str(fd, "dir") === "up" ? -1 : 1);
  refreshPublic();
}
