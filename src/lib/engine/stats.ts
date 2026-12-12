/** Chiffres et séjours du tableau de bord — pur, sans accès aux données. */
import type { Booking, ISODate } from "@/lib/types";
import type { Occupancy, RoomIndex } from "./availability";
import { eachNight } from "./dates";

/** Airbnb exporte aussi les dates fermées à la main : ce ne sont pas des séjours. */
export function isStay(o: Occupancy): boolean {
  if (o.source === "block") return false;
  return !(o.source === "airbnb" && /not available|indisponible/i.test(o.label ?? ""));
}

/** Nuit → nombre de chambres occupées par un séjour (une formule compte pour toutes ses chambres). */
export function occupiedRooms(roomIds: string[], from: ISODate, to: ISODate, occupancies: Occupancy[], index: RoomIndex): Map<ISODate, number> {
  const rooms = new Set(roomIds);
  const perNight = new Map<ISODate, Set<string>>(eachNight(from, to).map((n) => [n, new Set()]));
  for (const o of occupancies.filter(isStay)) {
    const start = o.start_date > from ? o.start_date : from;
    const end = o.end_date < to ? o.end_date : to;
    if (start >= end) continue;
    for (const night of eachNight(start, end)) {
      for (const room of index.get(o.unit_id) ?? []) if (rooms.has(room)) perNight.get(night)?.add(room);
    }
  }
  return new Map([...perNight].map(([night, set]) => [night, set.size]));
}

export interface MonthRevenue {
  /** « YYYY-MM » */
  month: string;
  amount: number;
  nights: number;
  bookings: number;
}

/** Réservations confirmées, rangées par mois d'arrivée. */
export function revenueByMonth(year: number, bookings: Pick<Booking, "status" | "check_in" | "nights" | "total_amount">[]): MonthRevenue[] {
  const months: MonthRevenue[] = Array.from({ length: 12 }, (_, i) => ({ month: `${year}-${String(i + 1).padStart(2, "0")}`, amount: 0, nights: 0, bookings: 0 }));
  for (const b of bookings) {
    if (b.status !== "confirmed" || !b.check_in.startsWith(`${year}-`)) continue;
    const m = months[Number(b.check_in.slice(5, 7)) - 1];
    m.amount += b.total_amount;
    m.nights += b.nights;
    m.bookings += 1;
  }
  return months;
}
