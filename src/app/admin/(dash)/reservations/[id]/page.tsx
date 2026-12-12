import { ArrowLeft, Check, ExternalLink, Mail, Phone } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { PageTitle, Section, StatusBadge } from "@/components/admin/ui";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { capitalize, plural, timeLeft, unitInfo } from "@/lib/admin";
import { canTransition, getBooking } from "@/lib/data/admin";
import { getCatalog } from "@/lib/data/catalog";
import { bookingUrl } from "@/lib/email/send";
import { formatDate, formatTime, formatXOF, whatsappLink } from "@/lib/format";
import type { Booking, Property } from "@/lib/types";
import { extendBookingAction, saveBookingNotesAction, setBookingStatusAction } from "../../../actions";

export const metadata = { title: "Réservation" };

const PERIOD_LABELS: Record<string, string> = { night: "nuit", week: "semaine", month: "mois" };

/** Messages WhatsApp prêts à envoyer, dans la langue du client. */
function messages(b: Booking, property?: Property): { label: string; text: string }[] {
  const en = b.locale === "en";
  const place = property ? `${property.name}, ${property.city}` : "";
  const from = formatDate(b.check_in, b.locale, { weekday: "long", day: "numeric", month: "long" });
  const time = formatTime(property?.check_in_from ?? null);
  const map = property?.lat && property.lng ? `https://www.google.com/maps/search/?api=1&query=${property.lat},${property.lng}` : "";
  const hello = en ? `Hello ${b.guest_name},` : `Bonjour ${b.guest_name},`;
  const write = { label: "Écrire un message", text: en ? `${hello} about your booking ${b.reference}: ` : `${hello} concernant votre réservation ${b.reference} : ` };
  if (b.status === "pending_payment") {
    return [
      {
        label: "Rappeler le paiement",
        text: en
          ? `${hello} your booking ${b.reference} at ${place} is waiting for your bank transfer of ${formatXOF(b.total_amount, "en")}. The details are here: ${bookingUrl(b)}`
          : `${hello} votre réservation ${b.reference} à ${place} attend votre virement de ${formatXOF(b.total_amount)}. Toutes les informations sont ici : ${bookingUrl(b)}`,
      },
      write,
    ];
  }
  if (b.status === "confirmed") {
    return [
      {
        label: "Préparer l'arrivée",
        text: en
          ? `${hello} we look forward to welcoming you on ${from}${time ? `, from ${time.replace("h", ":")}` : ""}, at ${place}. What time do you expect to arrive?${map ? ` Here is the location: ${map}` : ""}`
          : `${hello} nous vous attendons ${from}${time ? `, à partir de ${time}` : ""}, à ${place}. Vers quelle heure pensez-vous arriver ?${map ? ` Voici l'emplacement : ${map}` : ""}`,
      },
      write,
    ];
  }
  return [write];
}

export default async function BookingDetail({ params }: PageProps<"/admin/reservations/[id]">) {
  const { id } = await params;
  const [booking, catalog] = await Promise.all([getBooking(id), getCatalog()]);
  if (!booking) notFound();
  const { name, property } = unitInfo(catalog, booking.unit_id);
  const pb = booking.price_breakdown as { lines?: { amount: number; period: string; nights: number; subtotal: number }[]; capped_at?: { nights: number; total: number } | null } | null;
  const dt = (v: string) => formatDate(v, "fr", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const full = (d: string) => capitalize(formatDate(d, "fr", { weekday: "long", day: "numeric", month: "long" }));
  const canConfirm = canTransition(booking.status, "confirmed");
  const canCancel = canTransition(booking.status, "cancelled");
  const left = timeLeft(booking.expires_at);
  const [mainMessage, ...otherMessages] = messages(booking, property);
  const history = [
    { label: "Demande reçue", at: booking.created_at },
    { label: "Confirmée", at: booking.paid_at },
    { label: booking.cancel_reason ? `Annulée : ${booking.cancel_reason}` : "Annulée", at: booking.cancelled_at },
    { label: "Expirée, sans paiement", at: booking.status === "expired" ? booking.expires_at : null },
  ].filter((h): h is { label: string; at: string } => Boolean(h.at));

  return (
    <>
      <Link href="/admin/reservations" className="mb-4 inline-flex items-center gap-1.5 text-ink-700 hover:text-ink-900"><ArrowLeft className="size-4" aria-hidden /> Réservations</Link>
      <PageTitle intro={<span className="flex flex-wrap items-center gap-3"><StatusBadge status={booking.status} /> {booking.reference}</span>}>{booking.guest_name}</PageTitle>

      <dl className="card mb-10 grid grid-cols-2 gap-px bg-ink-900/10 lg:grid-cols-4 [&>div]:bg-white [&>div]:px-5 [&>div]:py-4 [&_dt]:text-sm [&_dt]:text-ink-500">
        <div><dt>Arrivée</dt><dd className="font-semibold">{full(booking.check_in)}</dd>{property?.check_in_from && <dd className="text-ink-700">dès {formatTime(property.check_in_from)}</dd>}</div>
        <div><dt>Départ</dt><dd className="font-semibold">{full(booking.check_out)}</dd>{property?.check_out_until && <dd className="text-ink-700">avant {formatTime(property.check_out_until)}</dd>}</div>
        <div><dt>{property?.city}</dt><dd className="font-semibold">{name}</dd><dd className="text-ink-700">{plural(booking.nights, "nuit")}, {plural(booking.guests, "personne")}</dd></div>
        <div><dt>Prix total</dt><dd className="text-xl font-semibold tabular-nums">{formatXOF(booking.total_amount)}</dd></div>
      </dl>

      <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
        <div className="order-last min-w-0 space-y-10 lg:order-none">
          <Section title="Contacter le client">
            {booking.message && <blockquote className="mb-4 border-l-2 border-soleil-500 py-1 pl-4 text-lg">« {booking.message} »</blockquote>}
            <div className="flex flex-wrap gap-2">
              {[mainMessage, ...otherMessages].map((m, i) => (
                <a key={m.label} href={whatsappLink(booking.guest_phone, m.text)} target="_blank" rel="noopener noreferrer" className={i === 0 ? "btn bg-[#156b40] px-5 py-2.5 text-white hover:bg-[#0f5431]" : "btn-secondary bg-white px-5 py-2.5"}>
                  <WhatsAppIcon className="size-4" /> {m.label}
                </a>
              ))}
            </div>
            <ul className="card mt-4 divide-y divide-ink-900/10">
              <li><a href={`tel:${booking.guest_phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-3 px-5 py-3 hover:bg-lin-50"><Phone className="size-5 text-ink-500" strokeWidth={1.6} aria-hidden /> {booking.guest_phone}</a></li>
              {booking.guest_email && <li><a href={`mailto:${booking.guest_email}?subject=${encodeURIComponent(`Réservation ${booking.reference}`)}`} className="flex items-center gap-3 px-5 py-3 break-all hover:bg-lin-50"><Mail className="size-5 shrink-0 text-ink-500" strokeWidth={1.6} aria-hidden /> {booking.guest_email}</a></li>}
              <li><a href={bookingUrl(booking)} target="_blank" className="flex items-center gap-3 px-5 py-3 hover:bg-lin-50"><ExternalLink className="size-5 text-ink-500" strokeWidth={1.6} aria-hidden /> Voir la page du client ({booking.locale === "en" ? "anglais" : "français"})</a></li>
            </ul>
          </Section>

          {pb?.lines?.length ? (
            <Section title="Détail du prix">
              <ul className="card divide-y divide-ink-900/10">
                {pb.lines.map((l, i) => (
                  <li key={i} className="flex justify-between gap-4 px-5 py-3"><span>{plural(l.nights, "nuit")} à {formatXOF(l.amount)} / {PERIOD_LABELS[l.period] ?? l.period}</span><span className="tabular-nums">{formatXOF(l.subtotal)}</span></li>
                ))}
                {pb.capped_at && <li className="px-5 py-3 text-atlantic-700">Ramené au prix d&apos;un séjour de {pb.capped_at.nights} nuits : {formatXOF(pb.capped_at.total)}</li>}
              </ul>
            </Section>
          ) : null}

          <Section title="Notes pour vous">
            <ActionForm action={saveBookingNotesAction}>
              <input type="hidden" name="id" value={booking.id} />
              <textarea key={booking.admin_notes} name="admin_notes" defaultValue={booking.admin_notes ?? ""} rows={3} className="field" aria-label="Notes" placeholder="Le client ne voit pas ces notes." />
              <SubmitButton variant="secondary" className="mt-2 bg-white">Enregistrer la note</SubmitButton>
            </ActionForm>
          </Section>
        </div>

        <div className="space-y-10">
          {canConfirm && (
            <Section title={booking.status === "expired" ? "Paiement reçu en retard ?" : "Paiement attendu"}>
              {booking.status === "pending_payment" && <p className="mb-3 text-ink-700">{left ? `La demande expire dans ${left}.` : "Le délai de paiement est dépassé : les dates ne sont plus gardées."}</p>}
              <ActionForm action={setBookingStatusAction}>
                <input type="hidden" name="id" value={booking.id} />
                <input type="hidden" name="status" value="confirmed" />
                <SubmitButton className="w-full" confirm={`Confirmer que les ${formatXOF(booking.total_amount)} sont bien arrivés ?`}><Check className="size-4" aria-hidden /> Paiement reçu, confirmer</SubmitButton>
              </ActionForm>
              {booking.guest_email && <p className="mt-2 text-sm text-ink-500">Le client reçoit un email de confirmation.</p>}
              {booking.status === "pending_payment" && (
                <ActionForm action={extendBookingAction} className="mt-3">
                  <input type="hidden" name="id" value={booking.id} />
                  <SubmitButton variant="secondary" className="w-full bg-white">Laisser 24 heures de plus</SubmitButton>
                </ActionForm>
              )}
            </Section>
          )}

          <Section title="Historique">
            <ol className="space-y-3">{history.map((h) => <li key={h.label}><span className="block">{h.label}</span><span className="text-sm text-ink-500">{dt(h.at)}</span></li>)}</ol>
          </Section>

          {canCancel && (
            <details className="border-t border-ink-900/15 pt-4">
              <summary className="cursor-pointer text-red-700">Annuler cette réservation</summary>
              <ActionForm action={setBookingStatusAction} className="mt-4 space-y-3">
                <input type="hidden" name="id" value={booking.id} />
                <input type="hidden" name="status" value="cancelled" />
                <div><label htmlFor="reason" className="field-label">Raison (pour vous)</label><input id="reason" name="reason" className="field" /></div>
                <input type="hidden" name="notify" value="off" />
                {booking.guest_email && <label className="flex items-center gap-3"><input type="checkbox" name="notify" value="on" defaultChecked className="size-4 accent-marine-500" /> Prévenir le client par email</label>}
                <SubmitButton variant="danger" className="w-full" confirm="Annuler cette réservation ? Ses dates seront de nouveau libres.">Annuler la réservation</SubmitButton>
              </ActionForm>
            </details>
          )}
        </div>
      </div>
    </>
  );
}
