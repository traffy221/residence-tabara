/**
 * Moteur de prix — pur.
 *
 * Pour chaque nuit, on retient les tarifs actifs de l'unité valides à cette date et dont la
 * durée minimale/maximale accepte la durée totale du séjour. Priorité la plus haute, puis
 * min_nights le plus grand (le tarif dégressif l'emporte). Coût de la nuit = montant / période.
 */
import type { ISODate, Rate, RatePeriod } from "@/lib/types";
import { addDays, diffDays, eachNight, isISODate } from "./dates";

export const PERIOD_NIGHTS: Record<RatePeriod, number> = { night: 1, week: 7, month: 30 };

export interface QuoteLine {
  rate_id: string;
  label: string | null;
  period: RatePeriod;
  amount: number;
  nights: number;
  subtotal: number;
}

export type Quote =
  | {
      ok: true;
      nights: number;
      /** Montant dû (plafonné si `capped_at`). */
      total: number;
      currency: "XOF";
      /** Détail au prorata, avant plafonnement. */
      lines: QuoteLine[];
      /** Plafond appliqué : prix d'un séjour de `nights` nuits démarrant le même jour. */
      capped_at?: { nights: number; total: number };
    }
  | { ok: false; reason: "INVALID_DATES" | "NO_RATE"; nights: number; missing_dates?: ISODate[] };

export function rateApplies(rate: Rate, unitId: string, night: ISODate, stayNights: number): boolean {
  return (
    rate.is_active &&
    rate.unit_id === unitId &&
    stayNights >= rate.min_nights &&
    (rate.max_nights == null || stayNights <= rate.max_nights) &&
    (rate.valid_from == null || night >= rate.valid_from) &&
    (rate.valid_to == null || night <= rate.valid_to)
  );
}

export function pickRate(rates: Rate[], unitId: string, night: ISODate, stayNights: number): Rate | null {
  let best: Rate | null = null;
  for (const r of rates) {
    if (!rateApplies(r, unitId, night, stayNights)) continue;
    if (
      !best ||
      r.priority > best.priority ||
      (r.priority === best.priority && r.min_nights > best.min_nights) ||
      (r.priority === best.priority && r.min_nights === best.min_nights && nightly(r) < nightly(best))
    ) {
      best = r;
    }
  }
  return best;
}

const nightly = (r: Rate) => r.amount / PERIOD_NIGHTS[r.period];

/**
 * Prix d'un séjour. Garantie : le prix ne baisse jamais quand le séjour s'allonge.
 * Si un séjour plus long démarrant le même jour (durée = min_nights d'un tarif plus long,
 * ex. tarif mois dès 30 nuits) coûte moins cher, le prix est plafonné à ce montant.
 * Villa : prix = min(prorata semaine, tarif mois) dès 7 nuits.
 */
export function quote(unitId: string, checkIn: ISODate, checkOut: ISODate, rates: Rate[]): Quote {
  const base = baseQuote(unitId, checkIn, checkOut, rates);
  if (!base.ok) return base;
  const longer = [
    ...new Set(rates.filter((r) => r.is_active && r.unit_id === unitId && r.min_nights > base.nights).map((r) => r.min_nights)),
  ];
  let best: { nights: number; total: number } | null = null;
  for (const n of longer) {
    const q = baseQuote(unitId, checkIn, addDays(checkIn, n), rates);
    if (q.ok && q.total < (best?.total ?? base.total)) best = { nights: n, total: q.total };
  }
  return best ? { ...base, total: best.total, capped_at: best } : base;
}

function baseQuote(unitId: string, checkIn: ISODate, checkOut: ISODate, rates: Rate[]): Quote {
  if (!isISODate(checkIn) || !isISODate(checkOut) || checkOut <= checkIn) {
    return { ok: false, reason: "INVALID_DATES", nights: 0 };
  }
  const stayNights = diffDays(checkIn, checkOut);
  const byRate = new Map<string, { rate: Rate; nights: number }>();
  const missing: ISODate[] = [];

  for (const night of eachNight(checkIn, checkOut)) {
    const r = pickRate(rates, unitId, night, stayNights);
    if (!r) {
      missing.push(night);
      continue;
    }
    const entry = byRate.get(r.id) ?? { rate: r, nights: 0 };
    entry.nights += 1;
    byRate.set(r.id, entry);
  }

  if (missing.length) return { ok: false, reason: "NO_RATE", nights: stayNights, missing_dates: missing };

  const lines: QuoteLine[] = [...byRate.values()].map(({ rate, nights }) => ({
    rate_id: rate.id,
    label: rate.label,
    period: rate.period,
    amount: rate.amount,
    nights,
    subtotal: Math.round((rate.amount * nights) / PERIOD_NIGHTS[rate.period]),
  }));
  const total = lines.reduce((s, l) => s + l.subtotal, 0);
  return { ok: true, nights: stayNights, total, currency: "XOF", lines };
}

/** Durée minimale de séjour réservable pour une unité (plus petit min_nights actif). */
export function minStay(unitId: string, rates: Rate[]): number | null {
  const mins = rates.filter((r) => r.is_active && r.unit_id === unitId).map((r) => r.min_nights);
  return mins.length ? Math.min(...mins) : null;
}

/** Tarifs « affichables » d'une unité, triés (pour la vitrine). */
export function displayRates(unitId: string, rates: Rate[], today: ISODate): Rate[] {
  return rates
    .filter(
      (r) =>
        r.is_active &&
        r.unit_id === unitId &&
        (r.valid_to == null || r.valid_to >= today),
    )
    .sort((a, b) => a.min_nights - b.min_nights || nightly(b) - nightly(a));
}
