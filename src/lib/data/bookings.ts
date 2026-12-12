import "server-only";
import { isDemoMode, isMisconfiguredProduction } from "@/lib/env";
import { buildRoomIndex, isAvailable, todayInDakar, diffDays, type Occupancy } from "@/lib/engine";
import { createServiceClient } from "@/lib/supabase/server";
import type { Booking, ISODate, Locale } from "@/lib/types";
import { getCatalog, getOccupancy } from "./catalog";
import { demo, demoId, demoReference, demoToken } from "./demo-store";

export interface NewBooking {
  unit_id: string;
  check_in: ISODate;
  check_out: ISODate;
  guests: number;
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  message: string | null;
  locale: Locale;
  total_amount: number;
  price_breakdown: unknown;
  expiry_hours: number;
}

export type BookingError = "NOT_AVAILABLE" | "UNIT_NOT_FOUND" | "INVALID_DATES" | "PAST_DATES" | "TOO_MANY_GUESTS" | "UNKNOWN";

export class BookingCreationError extends Error {
  constructor(public code: BookingError) {
    super(code);
  }
}

const KNOWN: BookingError[] = ["NOT_AVAILABLE", "UNIT_NOT_FOUND", "INVALID_DATES", "PAST_DATES", "TOO_MANY_GUESTS"];

/** Crée une demande (statut pending_payment). Vérification atomique des conflits côté base. */
export async function createBooking(input: NewBooking): Promise<Booking> {
  if (isMisconfiguredProduction) {
    console.error("createBooking refusé : Supabase non configuré en production");
    throw new BookingCreationError("UNKNOWN");
  }
  if (isDemoMode) return createDemoBooking(input);

  const { data, error } = await createServiceClient().rpc("create_booking", {
    p_unit_id: input.unit_id,
    p_check_in: input.check_in,
    p_check_out: input.check_out,
    p_guests: input.guests,
    p_guest_name: input.guest_name,
    p_guest_email: input.guest_email,
    p_guest_phone: input.guest_phone,
    p_message: input.message ?? "",
    p_locale: input.locale,
    p_total_amount: input.total_amount,
    p_price_breakdown: input.price_breakdown,
    p_expiry_hours: input.expiry_hours,
  });
  if (error) {
    const code = KNOWN.find((k) => error.message.includes(k));
    if (!code) console.error("create_booking", error);
    throw new BookingCreationError(code ?? "UNKNOWN");
  }
  return data as Booking;
}

async function createDemoBooking(input: NewBooking): Promise<Booking> {
  const s = demo();
  const catalog = await getCatalog();
  const unit = catalog.units.find((u) => u.id === input.unit_id && u.is_active);
  if (!unit) throw new BookingCreationError("UNIT_NOT_FOUND");
  if (input.check_out <= input.check_in) throw new BookingCreationError("INVALID_DATES");
  if (input.check_in < todayInDakar()) throw new BookingCreationError("PAST_DATES");
  if (input.guests > unit.max_guests) throw new BookingCreationError("TOO_MANY_GUESTS");
  const occ = await getOccupancy(unit.property_id, input.check_in, input.check_out);
  if (!isAvailable(unit.id, input.check_in, input.check_out, occ, buildRoomIndex(catalog.units, catalog.combinations))) {
    throw new BookingCreationError("NOT_AVAILABLE");
  }
  const now = new Date();
  const booking: Booking = {
    id: demoId(),
    reference: demoReference(),
    access_token: demoToken(),
    property_id: unit.property_id,
    unit_id: unit.id,
    check_in: input.check_in,
    check_out: input.check_out,
    nights: diffDays(input.check_in, input.check_out),
    guests: input.guests,
    guest_name: input.guest_name,
    guest_email: input.guest_email,
    guest_phone: input.guest_phone,
    message: input.message,
    locale: input.locale,
    status: "pending_payment",
    total_amount: input.total_amount,
    currency: "XOF",
    price_breakdown: input.price_breakdown,
    payment_method: "bank_transfer",
    expires_at: new Date(now.getTime() + input.expiry_hours * 3_600_000).toISOString(),
    paid_at: null,
    cancelled_at: null,
    cancel_reason: null,
    admin_notes: null,
    created_at: now.toISOString(),
  };
  s.bookings.push(booking);
  return booking;
}

/** Accès client à sa réservation : référence + jeton secret (lien reçu par email). */
export async function getBookingForGuest(reference: string, token: string): Promise<Booking | null> {
  if (!reference || !token) return null;
  if (isDemoMode) {
    return demo().bookings.find((b) => b.reference === reference && b.access_token === token) ?? null;
  }
  const { data } = await createServiceClient()
    .from("bookings")
    .select("*")
    .eq("reference", reference)
    .eq("access_token", token)
    .maybeSingle();
  return (data as Booking) ?? null;
}

/** Passe en « expired » les demandes non payées échues et les renvoie (pour notifier). */
export async function expirePendingBookings(now: Date = new Date()): Promise<Booking[]> {
  if (isDemoMode) {
    const expired: Booking[] = [];
    for (const b of demo().bookings) {
      if (b.status === "pending_payment" && b.expires_at && new Date(b.expires_at) <= now) {
        b.status = "expired";
        expired.push(b);
      }
    }
    return expired;
  }
  const { data, error } = await createServiceClient().rpc("expire_pending_bookings");
  if (error) throw new Error(error.message);
  return (data as Booking[]) ?? [];
}

/** Occupation publique d'une propriété (sans données personnelles). */
export async function getPublicOccupancy(propertyId: string, from: ISODate, to: ISODate): Promise<Occupancy[]> {
  const occ = await getOccupancy(propertyId, from, to);
  return occ.map(({ unit_id, start_date, end_date, source }) => ({ unit_id, start_date, end_date, source }));
}

