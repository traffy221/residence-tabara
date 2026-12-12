"use server";

import { after } from "next/server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { BookingCreationError, createBooking } from "@/lib/data/bookings";
import { getCatalog, getPendingExpiryHours } from "@/lib/data/catalog";
import { sendBookingRequestEmails } from "@/lib/email/send";
import { isISODate, quote, todayInDakar } from "@/lib/engine";
import type { Booking } from "@/lib/types";

export interface BookingFormState {
  error?: "generic" | "invalid" | "NOT_AVAILABLE" | "NO_RATE" | "TOO_MANY_GUESTS" | "PAST_DATES" | "INVALID_DATES";
  fields?: string[];
}

const schema = z.object({
  locale: z.enum(routing.locales),
  unit_id: z.string().min(1),
  check_in: z.string().refine(isISODate),
  check_out: z.string().refine(isISODate),
  guests: z.coerce.number().int().min(1).max(30),
  guest_name: z.string().trim().min(2).max(120),
  guest_email: z.email().trim().max(200),
  guest_phone: z.string().trim().regex(/^[+\d][\d\s().-]{5,24}$/),
  message: z.string().trim().max(1500).optional().default(""),
  consent: z.literal("on"),
  // Pot de miel anti-robots : doit rester vide
  website: z.string().max(0).optional(),
});

export async function createBookingAction(_prev: BookingFormState, formData: FormData): Promise<BookingFormState> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: "invalid", fields: [...new Set(parsed.error.issues.map((i) => String(i.path[0])))] };
  }
  const input = parsed.data;
  if (input.check_out <= input.check_in) return { error: "INVALID_DATES" };
  if (input.check_in < todayInDakar()) return { error: "PAST_DATES" };

  const catalog = await getCatalog();
  const unit = catalog.units.find((u) => u.id === input.unit_id && u.is_active);
  const property = unit && catalog.properties.find((p) => p.id === unit.property_id && p.is_published);
  if (!unit || !property) return { error: "generic" };
  if (input.guests > unit.max_guests) return { error: "TOO_MANY_GUESTS" };

  // Le prix est toujours recalculé côté serveur (jamais celui envoyé par le navigateur).
  const q = quote(unit.id, input.check_in, input.check_out, catalog.rates);
  if (!q.ok) return { error: q.reason === "NO_RATE" ? "NO_RATE" : "INVALID_DATES" };

  let booking: Booking;
  try {
    booking = await createBooking({
      unit_id: unit.id,
      check_in: input.check_in,
      check_out: input.check_out,
      guests: input.guests,
      guest_name: input.guest_name,
      guest_email: input.guest_email.toLowerCase(),
      guest_phone: input.guest_phone,
      message: input.message || null,
      locale: input.locale,
      total_amount: q.total,
      price_breakdown: { lines: q.lines, nights: q.nights, capped_at: q.capped_at ?? null },
      expiry_hours: await getPendingExpiryHours(),
    });
  } catch (e) {
    if (e instanceof BookingCreationError && e.code !== "UNKNOWN" && e.code !== "UNIT_NOT_FOUND") return { error: e.code };
    console.error("createBookingAction", e);
    return { error: "generic" };
  }

  after(() => sendBookingRequestEmails(booking));

  redirect(
    getPathname({
      href: { pathname: "/reservation/[reference]", params: { reference: booking.reference }, query: { t: booking.access_token } },
      locale: input.locale,
    }),
  );
}
