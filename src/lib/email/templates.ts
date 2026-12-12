/** Gabarits d'emails transactionnels FR/EN (HTML simple, compatible clients mail). */
import { formatDate, formatXOF } from "@/lib/format";
import type { BankDetails, Booking, Locale } from "@/lib/types";

export interface EmailContext {
  booking: Booking;
  unitName: string;
  propertyName: string;
  city: string;
  bookingUrl: string;
  bank: BankDetails | null;
  whatsapp: string;
}

export interface EmailMessage {
  subject: string;
  html: string;
  text: string;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(title: string, body: string): string {
  return `<!doctype html><html><body style="margin:0;background:#f7f4ee;font-family:Arial,Helvetica,sans-serif;color:#14233f">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" style="max-width:560px;background:#fff;border-radius:2px;border:1px solid #e0d7c9">
<tr><td style="padding:24px 28px;border-bottom:1px solid #e0d7c9"><span style="font-family:Georgia,serif;font-size:22px;color:#10244a">Résidence Tabara</span>
<span style="font-size:13px;color:#626d84;margin-left:8px">Thiès · Saly</span></td></tr>
<tr><td style="padding:28px"><h1 style="font-family:Georgia,serif;font-weight:normal;font-size:26px;color:#1c3d70;margin:0 0 16px">${esc(title)}</h1>${body}</td></tr>
</table></td></tr></table></body></html>`;
}

const row = (k: string, v: string) =>
  `<tr><td style="padding:6px 0;color:#626d84;font-size:14px">${esc(k)}</td><td style="padding:6px 0;font-size:14px;text-align:right;font-weight:bold">${esc(v)}</td></tr>`;

const table = (rows: string) => `<table role="presentation" width="100%" style="border-collapse:collapse;margin:16px 0">${rows}</table>`;
const p = (s: string) => `<p style="font-size:15px;line-height:1.55;margin:0 0 12px">${s}</p>`;
const button = (href: string, label: string) =>
  `<p style="margin:24px 0"><a href="${esc(href)}" style="background:#1c3d70;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:2px;font-weight:bold;font-size:14px">${esc(label)}</a></p>`;

const L = {
  fr: {
    reference: "Référence",
    stay: "Séjour",
    dates: "Dates",
    guests: "Personnes",
    amount: "Montant",
    holder: "Titulaire",
    bank: "Banque",
    iban: "IBAN",
    rib: "RIB",
    bic: "BIC",
    view: "Voir ma réservation",
  },
  en: {
    reference: "Reference",
    stay: "Stay",
    dates: "Dates",
    guests: "Guests",
    amount: "Amount",
    holder: "Account holder",
    bank: "Bank",
    iban: "IBAN",
    rib: "RIB",
    bic: "BIC",
    view: "View my booking",
  },
} satisfies Record<Locale, Record<string, string>>;

function stayRows(c: EmailContext, l: Locale) {
  const b = c.booking;
  return (
    row(L[l].reference, b.reference) +
    row(L[l].stay, `${c.propertyName} (${c.city}) — ${c.unitName}`) +
    row(L[l].dates, `${formatDate(b.check_in, l)} → ${formatDate(b.check_out, l)} (${b.nights})`) +
    row(L[l].guests, String(b.guests)) +
    row(L[l].amount, formatXOF(b.total_amount, l))
  );
}

function bankBlock(c: EmailContext, l: Locale): string {
  const bank = c.bank;
  const hasBank = bank && (bank.iban || bank.rib);
  if (!hasBank) {
    return p(l === "fr" ? "Les coordonnées bancaires vous seront communiquées par WhatsApp." : "The bank details will be sent to you on WhatsApp.");
  }
  return table(
    [
      bank.holder && row(L[l].holder, bank.holder),
      bank.bank && row(L[l].bank, bank.bank),
      bank.iban && row(L[l].iban, bank.iban),
      bank.rib && row(L[l].rib, bank.rib),
      bank.bic && row(L[l].bic, bank.bic),
    ]
      .filter(Boolean)
      .join(""),
  ) + (bank.note ? p(esc(bank.note)) : "");
}

export function guestRequestEmail(c: EmailContext): EmailMessage {
  const l = c.booking.locale;
  const deadline = c.booking.expires_at ? formatDate(c.booking.expires_at, l, { dateStyle: "full", timeStyle: "short" }) : "";
  if (l === "en") {
    const subject = `Booking request ${c.booking.reference} — payment details`;
    const html = layout(
      "Your request has been recorded",
      p(`Hello ${esc(c.booking.guest_name)},`) +
        p("Thank you for your request. To confirm your stay, please make a bank transfer quoting the reference below.") +
        table(stayRows(c, l)) +
        `<h2 style="font-size:16px;margin:20px 0 4px">Bank details</h2>` +
        bankBlock(c, l) +
        p(`<strong>Reference to include in the transfer: ${esc(c.booking.reference)}</strong>`) +
        (deadline ? p(`Please pay before <strong>${esc(deadline)}</strong>. After that, the request expires and the dates are released.`) : "") +
        button(c.bookingUrl, L.en.view) +
        p("Your host will confirm the booking by email as soon as the transfer is received."),
    );
    return { subject, html, text: `Booking ${c.booking.reference}: ${formatXOF(c.booking.total_amount, l)}. Details: ${c.bookingUrl}` };
  }
  const subject = `Demande de réservation ${c.booking.reference} — informations de paiement`;
  const html = layout(
    "Votre demande est enregistrée",
    p(`Bonjour ${esc(c.booking.guest_name)},`) +
      p("Merci pour votre demande. Pour confirmer votre séjour, effectuez un virement en indiquant la référence ci-dessous.") +
      table(stayRows(c, l)) +
      `<h2 style="font-size:16px;margin:20px 0 4px">Coordonnées bancaires</h2>` +
      bankBlock(c, l) +
      p(`<strong>Référence à indiquer dans le virement : ${esc(c.booking.reference)}</strong>`) +
      (deadline ? p(`À régler avant le <strong>${esc(deadline)}</strong>. Passé ce délai, la demande expire et les dates sont libérées.`) : "") +
      button(c.bookingUrl, L.fr.view) +
      p("Votre hôte confirmera la réservation par email dès réception du virement."),
  );
  return { subject, html, text: `Réservation ${c.booking.reference} : ${formatXOF(c.booking.total_amount, l)}. Détails : ${c.bookingUrl}` };
}

export function adminNewRequestEmail(c: EmailContext, adminUrl: string): EmailMessage {
  const b = c.booking;
  const subject = `Nouvelle demande ${b.reference} — ${c.propertyName} ${c.unitName} — ${formatXOF(b.total_amount)}`;
  const html = layout(
    "Nouvelle demande de réservation",
    table(
      stayRows(c, "fr") +
        row("Client", b.guest_name) +
        row("Email", b.guest_email) +
        row("Téléphone", b.guest_phone) +
        row("Langue", b.locale.toUpperCase()),
    ) +
      (b.message ? p(`<em>« ${esc(b.message)} »</em>`) : "") +
      p("Statut : en attente de paiement. Touchez « Paiement reçu » dans le tableau de bord à réception du virement.") +
      button(adminUrl, "Ouvrir la réservation"),
  );
  return { subject, html, text: `${subject}\n${adminUrl}` };
}

export function guestConfirmedEmail(c: EmailContext): EmailMessage {
  const l = c.booking.locale;
  if (l === "en") {
    return {
      subject: `Booking confirmed — ${c.booking.reference}`,
      html: layout(
        "Your booking is confirmed",
        p(`Hello ${esc(c.booking.guest_name)},`) +
          p("We have received your payment: your stay is confirmed. We look forward to welcoming you!") +
          table(stayRows(c, l)) +
          button(c.bookingUrl, L.en.view),
      ),
      text: `Booking ${c.booking.reference} confirmed. ${c.bookingUrl}`,
    };
  }
  return {
    subject: `Réservation confirmée — ${c.booking.reference}`,
    html: layout(
      "Votre réservation est confirmée",
      p(`Bonjour ${esc(c.booking.guest_name)},`) +
        p("Nous avons bien reçu votre paiement : votre séjour est confirmé. Au plaisir de vous accueillir !") +
        table(stayRows(c, l)) +
        button(c.bookingUrl, L.fr.view),
    ),
    text: `Réservation ${c.booking.reference} confirmée. ${c.bookingUrl}`,
  };
}

export function guestEndedEmail(c: EmailContext, kind: "cancelled" | "expired"): EmailMessage {
  const l = c.booking.locale;
  const fr = {
    cancelled: ["Réservation annulée", "Votre réservation a été annulée."],
    expired: ["Demande expirée", "Nous n'avons pas reçu le virement dans le délai prévu : votre demande a expiré et les dates ont été libérées. N'hésitez pas à refaire une demande."],
  }[kind];
  const en = {
    cancelled: ["Booking cancelled", "Your booking has been cancelled."],
    expired: ["Request expired", "We did not receive the transfer in time: your request has expired and the dates have been released. Feel free to make a new request."],
  }[kind];
  const [title, text] = l === "en" ? en : fr;
  return {
    subject: `${title} — ${c.booking.reference}`,
    html: layout(title, p(`${l === "en" ? "Hello" : "Bonjour"} ${esc(c.booking.guest_name)},`) + p(text) + table(stayRows(c, l))),
    text: `${title} — ${c.booking.reference}`,
  };
}
