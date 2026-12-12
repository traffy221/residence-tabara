/** Données d'exemple du mode démo (sans Supabase) : clients fictifs, dates relatives à aujourd'hui. */
import { addDays, diffDays, todayInDakar } from "@/lib/engine";
import type { Block, Booking, ExternalCalendar, ExternalEvent, Unit } from "@/lib/types";

export function demoSamples(units: Unit[]): { bookings: Booking[]; blocks: Block[]; calendars: ExternalCalendar[]; events: ExternalEvent[] } {
  const today = todayInDakar();
  const day = (n: number) => addDays(today, n);
  const unit = (n: number) => units.find((u) => u.id.endsWith(String(n).padStart(12, "0")))!;
  const hours = (n: number) => new Date(Date.now() + n * 3_600_000).toISOString();

  const booking = (n: number, u: number, from: number, to: number, guest_name: string, total_amount: number, extra: Partial<Booking> = {}): Booking => ({
    id: `demo-${n}`,
    reference: `TAB-DEMO${n}`,
    access_token: `demo-token-${n}`,
    property_id: unit(u).property_id,
    unit_id: unit(u).id,
    check_in: day(from),
    check_out: day(to),
    nights: diffDays(day(from), day(to)),
    guests: 2,
    guest_name,
    guest_email: `client${n}@example.com`,
    guest_phone: "+221 70 000 00 00",
    message: null,
    locale: "fr",
    status: "confirmed",
    total_amount,
    currency: "XOF",
    price_breakdown: {},
    payment_method: "bank_transfer",
    expires_at: null,
    paid_at: hours(-200),
    cancelled_at: null,
    cancel_reason: null,
    admin_notes: null,
    created_at: hours(-240 + n),
    ...extra,
  });
  const calendar = (n: number, u: number, source: ExternalCalendar["source"], extra: Partial<ExternalCalendar> = {}): ExternalCalendar => ({
    id: `demo-cal-${n}`, unit_id: unit(u).id, source, url: `https://example.com/${source}-${n}.ics`, is_active: true, last_synced_at: hours(-0.2), last_status: "ok", last_error: null, ...extra,
  });
  const event = (n: number, cal: number, u: number, from: number, to: number, summary = "Reserved"): ExternalEvent => ({
    id: `demo-ev-${n}`, calendar_id: `demo-cal-${cal}`, unit_id: unit(u).id, uid: `demo-${n}`, start_date: day(from), end_date: day(to), summary,
  });

  return {
    bookings: [
      booking(1, 1, -2, 1, "Awa Exemple", 45000),
      booking(2, 2, 0, 4, "Marc Exemple", 60000, { locale: "en", message: "We land at 9 pm, is a late arrival possible?" }),
      booking(3, 16, 5, 12, "Famille Exemple", 350000, { guests: 6 }),
      booking(4, 3, 2, 5, "Ibrahima Exemple", 45000, { status: "pending_payment", paid_at: null, expires_at: hours(7) }),
      booking(5, 12, 14, 17, "Sophie Exemple", 90000, { status: "pending_payment", paid_at: null, expires_at: hours(41) }),
      booking(6, 4, -20, -15, "Fatou Exemple", 75000),
      booking(7, 11, -45, -40, "Julien Exemple", 150000),
      booking(8, 1, 8, 10, "Moussa Exemple", 36000, { status: "cancelled", cancelled_at: hours(-20), cancel_reason: "Voyage reporté" }),
      booking(9, 13, -80, -75, "Nora Exemple", 175000),
    ],
    blocks: [{ id: "demo-block-1", unit_id: unit(4).id, start_date: day(9), end_date: day(12), reason: "Peinture" }],
    calendars: [calendar(1, 1, "airbnb"), calendar(2, 11, "booking", { last_status: "error", last_synced_at: hours(-30), last_error: "Lien refusé (404)" })],
    events: [event(1, 1, 1, 1, 4), event(2, 1, 1, 15, 20), event(3, 2, 11, 0, 3, "CLOSED - Not available")],
  };
}
