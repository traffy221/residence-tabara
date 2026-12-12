import "server-only";
import { Resend } from "resend";
import { getPathname } from "@/i18n/navigation";
import { getBankDetails, getCatalog, getWhatsappNumber } from "@/lib/data/catalog";
import { env } from "@/lib/env";
import { t as tr } from "@/lib/format";
import { absoluteUrl } from "@/lib/seo/metadata";
import type { Booking } from "@/lib/types";
import {
  adminNewRequestEmail,
  guestConfirmedEmail,
  guestEndedEmail,
  guestRequestEmail,
  type EmailContext,
  type EmailMessage,
} from "./templates";

async function deliver(to: string, msg: EmailMessage, replyTo?: string) {
  if (!to) return; // réservation ajoutée à la main, sans email
  if (!env.resendApiKey) {
    console.info(`[email:dev] → ${to} | ${msg.subject}`);
    return;
  }
  if (process.env.NODE_ENV === "production" && /@resend\.dev>?$/.test(env.emailFrom)) {
    // Adresse de test Resend : seuls les emails vers le propriétaire du compte Resend sont délivrés.
    console.warn("[email] EMAIL_FROM utilise resend.dev : vérifiez un domaine dans Resend avant le lancement.");
  }
  const resend = new Resend(env.resendApiKey);
  const { error } = await resend.emails.send({
    from: env.emailFrom,
    to,
    subject: msg.subject,
    html: msg.html,
    text: msg.text,
    replyTo,
  });
  if (error) console.error("[email] échec d'envoi", msg.subject, error);
}

export function bookingUrl(b: Pick<Booking, "reference" | "access_token" | "locale">): string {
  return absoluteUrl(
    getPathname({
      href: { pathname: "/reservation/[reference]", params: { reference: b.reference }, query: { t: b.access_token } },
      locale: b.locale,
    }),
  );
}

async function context(booking: Booking): Promise<EmailContext> {
  const [catalog, bank, whatsapp] = await Promise.all([getCatalog(), getBankDetails(), getWhatsappNumber()]);
  const unit = catalog.units.find((u) => u.id === booking.unit_id);
  const property = catalog.properties.find((p) => p.id === booking.property_id);
  return {
    booking,
    unitName: unit ? tr(unit.name, booking.locale) : "",
    propertyName: property?.name ?? "",
    city: property?.city ?? "",
    bookingUrl: bookingUrl(booking),
    bank,
    whatsapp,
  };
}

/** Emails envoyés à la création d'une demande : client + gérant. N'échoue jamais. */
export async function sendBookingRequestEmails(booking: Booking) {
  try {
    const c = await context(booking);
    await Promise.all([
      deliver(booking.guest_email, guestRequestEmail(c), env.adminEmail || undefined),
      env.adminEmail
        ? deliver(env.adminEmail, adminNewRequestEmail(c, absoluteUrl(`/admin/reservations/${booking.id}`)), booking.guest_email)
        : Promise.resolve(),
    ]);
  } catch (e) {
    console.error("[email] sendBookingRequestEmails", e);
  }
}

export async function sendBookingStatusEmail(booking: Booking, kind: "confirmed" | "cancelled" | "expired") {
  try {
    const c = await context(booking);
    const msg = kind === "confirmed" ? guestConfirmedEmail(c) : guestEndedEmail(c, kind);
    await deliver(booking.guest_email, msg, env.adminEmail || undefined);
  } catch (e) {
    console.error("[email] sendBookingStatusEmail", e);
  }
}
