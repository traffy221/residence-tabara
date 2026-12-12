/**
 * Moteur de disponibilité — pur, sans accès aux données.
 *
 * Deux unités sont en conflit si elles partagent au moins une chambre physique.
 * Une chambre (kind = room) se couvre elle-même ; un ensemble (bundle) couvre les
 * chambres listées dans unit_combinations.
 */
import type { Booking, ISODate, Unit, UnitCombination } from "@/lib/types";
import { addDays, eachNight, overlaps } from "./dates";

export type OccupancySource = "booking" | "block" | "airbnb" | "booking_com" | "abritel" | "other";

export interface Occupancy {
  unit_id: string;
  start_date: ISODate;
  end_date: ISODate;
  source: OccupancySource;
  /** Id de la réservation / du blocage / de l'événement d'origine. */
  ref_id?: string;
  label?: string;
}

export type RoomIndex = Map<string, Set<string>>;

/** Pour chaque unité, l'ensemble des chambres physiques qu'elle occupe. */
export function buildRoomIndex(
  units: Pick<Unit, "id" | "kind">[],
  combinations: UnitCombination[],
): RoomIndex {
  const index: RoomIndex = new Map();
  for (const u of units) index.set(u.id, new Set(u.kind === "room" ? [u.id] : []));
  for (const c of combinations) index.get(c.bundle_id)?.add(c.room_id);
  return index;
}

export function unitsConflict(a: string, b: string, index: RoomIndex): boolean {
  if (a === b) return true;
  const ra = index.get(a);
  const rb = index.get(b);
  if (!ra || !rb) return false;
  for (const r of ra) if (rb.has(r)) return true;
  return false;
}

/** Ids des unités en conflit avec `unitId` (elle-même incluse). */
export function conflictingUnitIds(unitId: string, index: RoomIndex): Set<string> {
  const out = new Set<string>([unitId]);
  for (const other of index.keys()) if (unitsConflict(unitId, other, index)) out.add(other);
  return out;
}

/** Une demande en attente compte tant qu'elle n'a pas expiré. */
export function isBookingActive(
  b: Pick<Booking, "status" | "expires_at">,
  now: Date = new Date(),
): boolean {
  if (b.status === "confirmed") return true;
  if (b.status !== "pending_payment") return false;
  return !b.expires_at || new Date(b.expires_at).getTime() > now.getTime();
}

export function bookingsToOccupancy(
  bookings: Pick<Booking, "id" | "unit_id" | "check_in" | "check_out" | "status" | "expires_at" | "reference">[],
  now: Date = new Date(),
): Occupancy[] {
  return bookings
    .filter((b) => isBookingActive(b, now))
    .map((b) => ({
      unit_id: b.unit_id,
      start_date: b.check_in,
      end_date: b.check_out,
      source: "booking" as const,
      ref_id: b.id,
      label: b.reference,
    }));
}

/** Occupations qui empêchent de réserver `unitId` sur [from, to). */
export function findBlockingOccupancies(
  unitId: string,
  from: ISODate,
  to: ISODate,
  occupancies: Occupancy[],
  index: RoomIndex,
): Occupancy[] {
  const conflicting = conflictingUnitIds(unitId, index);
  return occupancies.filter(
    (o) => conflicting.has(o.unit_id) && overlaps(from, to, o.start_date, o.end_date),
  );
}

export function isAvailable(
  unitId: string,
  from: ISODate,
  to: ISODate,
  occupancies: Occupancy[],
  index: RoomIndex,
): boolean {
  if (to <= from) return false;
  return findBlockingOccupancies(unitId, from, to, occupancies, index).length === 0;
}

/** Nuits indisponibles pour `unitId` entre from et to (pour griser un calendrier). */
export function unavailableNights(
  unitId: string,
  from: ISODate,
  to: ISODate,
  occupancies: Occupancy[],
  index: RoomIndex,
): Set<ISODate> {
  const nights = new Set<ISODate>();
  for (const o of findBlockingOccupancies(unitId, from, to, occupancies, index)) {
    const start = o.start_date > from ? o.start_date : from;
    const end = o.end_date < to ? o.end_date : to;
    for (const n of eachNight(start, end)) nights.add(n);
  }
  return nights;
}

/**
 * Une arrivée est possible le jour J si la nuit J est libre.
 * Un départ est possible le jour J si toutes les nuits de l'arrivée à J-1 sont libres.
 */
export function maxCheckOut(
  checkIn: ISODate,
  blocked: Set<ISODate>,
  horizon: ISODate,
): ISODate | null {
  if (blocked.has(checkIn)) return null;
  let d = checkIn;
  while (d < horizon && !blocked.has(d)) d = addDays(d, 1);
  return d;
}

export interface Conflict {
  a: Occupancy;
  b: Occupancy;
}

/**
 * Chevauchements entre occupations d'unités en conflit (ex. réservation du site
 * et réservation Airbnb importée entre deux synchros). Pour le dashboard.
 */
export function detectConflicts(occupancies: Occupancy[], index: RoomIndex): Conflict[] {
  const out: Conflict[] = [];
  const sorted = [...occupancies].sort((x, y) => x.start_date.localeCompare(y.start_date));
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const a = sorted[i];
      const b = sorted[j];
      if (b.start_date >= a.end_date) break;
      if (a.source === b.source && a.ref_id && a.ref_id === b.ref_id) continue;
      // Deux événements importés d'une même plateforme pour la même unité ne sont pas un conflit
      // de double réservation à signaler (souvent un « Blocked » qui recouvre une réservation).
      if (a.unit_id === b.unit_id && a.source === b.source && a.source !== "booking") continue;
      if (unitsConflict(a.unit_id, b.unit_id, index) && overlaps(a.start_date, a.end_date, b.start_date, b.end_date)) {
        out.push({ a, b });
      }
    }
  }
  return out;
}
