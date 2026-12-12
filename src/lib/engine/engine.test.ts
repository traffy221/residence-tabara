import { describe, expect, it } from "vitest";
import { fixtureCombinations, fixtureRates, fixtureUnits } from "@/lib/data/fixtures";
import type { Booking, Rate } from "@/lib/types";
import {
  addDays,
  bookingsToOccupancy,
  buildRoomIndex,
  conflictingUnitIds,
  detectConflicts,
  diffDays,
  eachNight,
  isAvailable,
  isISODate,
  maxCheckOut,
  minStay,
  overlaps,
  quote,
  unavailableNights,
  type Occupancy,
} from "./index";

const unitId = (property: "thies" | "saly", slug: string) => {
  const pid = property === "thies" ? "11111111-1111-4111-8111-111111111111" : "22222222-2222-4222-8222-222222222222";
  const u = fixtureUnits.find((x) => x.property_id === pid && x.slug === slug);
  if (!u) throw new Error(`unité inconnue ${property}/${slug}`);
  return u.id;
};

const S1 = unitId("saly", "chambre-1");
const S2 = unitId("saly", "chambre-2");
const S3 = unitId("saly", "chambre-3");
const S12 = unitId("saly", "chambres-1-2");
const S123 = unitId("saly", "trois-chambres");
const VILLA = unitId("saly", "villa-entiere");
const T1 = unitId("thies", "chambre-1");
const T2 = unitId("thies", "chambre-2");
const THOUSE = unitId("thies", "maison-entiere");

const index = buildRoomIndex(fixtureUnits, fixtureCombinations);
const occ = (unit_id: string, start_date: string, end_date: string, source: Occupancy["source"] = "booking"): Occupancy => ({
  unit_id,
  start_date,
  end_date,
  source,
  ref_id: `${unit_id}-${start_date}-${source}`,
});

describe("dates", () => {
  it("valide les dates ISO", () => {
    expect(isISODate("2027-02-28")).toBe(true);
    expect(isISODate("2027-02-29")).toBe(false);
    expect(isISODate("2027-2-1")).toBe(false);
    expect(isISODate(null)).toBe(false);
  });
  it("calcule les nuits", () => {
    expect(diffDays("2027-01-30", "2027-02-02")).toBe(3);
    expect(eachNight("2027-12-30", "2028-01-02")).toEqual(["2027-12-30", "2027-12-31", "2028-01-01"]);
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });
  it("intervalles semi-ouverts : départ et arrivée le même jour ne se chevauchent pas", () => {
    expect(overlaps("2027-01-01", "2027-01-05", "2027-01-05", "2027-01-08")).toBe(false);
    expect(overlaps("2027-01-01", "2027-01-05", "2027-01-04", "2027-01-08")).toBe(true);
    expect(overlaps("2027-01-03", "2027-01-04", "2027-01-01", "2027-01-08")).toBe(true);
  });
});

describe("combinaisons Saly", () => {
  it("réserver la chambre 1 bloque 1+2, 3 chambres et villa — pas la chambre 2 ni la 3", () => {
    const o = [occ(S1, "2027-03-01", "2027-03-04")];
    const range = ["2027-03-02", "2027-03-03"] as const;
    expect(isAvailable(S12, ...range, o, index)).toBe(false);
    expect(isAvailable(S123, ...range, o, index)).toBe(false);
    expect(isAvailable(VILLA, ...range, o, index)).toBe(false);
    expect(isAvailable(S1, ...range, o, index)).toBe(false);
    expect(isAvailable(S2, ...range, o, index)).toBe(true);
    expect(isAvailable(S3, ...range, o, index)).toBe(true);
  });

  it("réserver la villa bloque tout", () => {
    const o = [occ(VILLA, "2027-03-01", "2027-03-08")];
    for (const u of [S1, S2, S3, S12, S123, VILLA]) {
      expect(isAvailable(u, "2027-03-05", "2027-03-06", o, index)).toBe(false);
    }
  });

  it("réserver 1+2 laisse la chambre 3 libre mais bloque 3 chambres et villa", () => {
    const o = [occ(S12, "2027-03-01", "2027-03-03")];
    expect(isAvailable(S3, "2027-03-01", "2027-03-03", o, index)).toBe(true);
    expect(isAvailable(S123, "2027-03-02", "2027-03-05", o, index)).toBe(false);
    expect(isAvailable(VILLA, "2027-03-02", "2027-03-05", o, index)).toBe(false);
    expect(isAvailable(S2, "2027-03-02", "2027-03-03", o, index)).toBe(false);
  });

  it("la chambre 3 bloque 3 chambres et villa mais pas 1+2", () => {
    const o = [occ(S3, "2027-03-01", "2027-03-03")];
    expect(isAvailable(S12, "2027-03-01", "2027-03-03", o, index)).toBe(true);
    expect(isAvailable(S123, "2027-03-01", "2027-03-03", o, index)).toBe(false);
  });

  it("l'arrivée le jour du départ précédent est possible", () => {
    const o = [occ(VILLA, "2027-03-01", "2027-03-08")];
    expect(isAvailable(S1, "2027-03-08", "2027-03-10", o, index)).toBe(true);
    expect(isAvailable(S1, "2027-02-25", "2027-03-01", o, index)).toBe(true);
  });

  it("liste des unités en conflit", () => {
    expect(conflictingUnitIds(S1, index)).toEqual(new Set([S1, S12, S123, VILLA]));
    expect(conflictingUnitIds(S3, index)).toEqual(new Set([S3, S123, VILLA]));
    expect(conflictingUnitIds(VILLA, index)).toEqual(new Set([S1, S2, S3, S12, S123, VILLA]));
  });
});

describe("Thiès : par chambre ou maison entière", () => {
  it("une chambre réservée bloque la maison entière, pas les autres chambres", () => {
    const o = [occ(T1, "2027-04-01", "2027-04-03")];
    expect(isAvailable(T2, "2027-04-01", "2027-04-03", o, index)).toBe(true);
    expect(isAvailable(THOUSE, "2027-04-02", "2027-04-04", o, index)).toBe(false);
  });
  it("la maison entière bloque chaque chambre", () => {
    const o = [occ(THOUSE, "2027-04-01", "2027-04-03")];
    expect(isAvailable(T2, "2027-04-02", "2027-04-05", o, index)).toBe(false);
  });
  it("les propriétés sont indépendantes", () => {
    const o = [occ(VILLA, "2027-04-01", "2027-04-30")];
    expect(isAvailable(T1, "2027-04-02", "2027-04-05", o, index)).toBe(true);
  });
});

describe("sources d'occupation", () => {
  it("blocages manuels et événements iCal bloquent aussi", () => {
    expect(isAvailable(S12, "2027-05-01", "2027-05-03", [occ(S2, "2027-05-02", "2027-05-03", "block")], index)).toBe(false);
    expect(isAvailable(S123, "2027-05-01", "2027-05-03", [occ(S3, "2027-04-28", "2027-05-02", "airbnb")], index)).toBe(false);
  });

  it("les demandes expirées, annulées ou échues ne bloquent pas", () => {
    const now = new Date("2027-01-10T12:00:00Z");
    const base = { unit_id: S1, check_in: "2027-02-01", check_out: "2027-02-03", reference: "TAB-X" };
    const bookings: Pick<Booking, "id" | "unit_id" | "check_in" | "check_out" | "status" | "expires_at" | "reference">[] = [
      { ...base, id: "a", status: "pending_payment", expires_at: "2027-01-10T11:00:00Z" }, // échue
      { ...base, id: "b", status: "cancelled", expires_at: null },
      { ...base, id: "c", status: "expired", expires_at: null },
    ];
    expect(bookingsToOccupancy(bookings, now)).toHaveLength(0);
    const active = bookingsToOccupancy(
      [
        { ...base, id: "d", status: "pending_payment", expires_at: "2027-01-11T11:00:00Z" },
        { ...base, id: "e", status: "confirmed", expires_at: null },
      ],
      now,
    );
    expect(active.map((o) => o.ref_id)).toEqual(["d", "e"]);
  });

  it("dates invalides → indisponible", () => {
    expect(isAvailable(S1, "2027-05-03", "2027-05-03", [], index)).toBe(false);
  });
});

describe("calendrier", () => {
  it("nuits indisponibles et départ maximal", () => {
    const o = [occ(S12, "2027-06-05", "2027-06-07")];
    const blocked = unavailableNights(S1, "2027-06-01", "2027-06-30", o, index);
    expect([...blocked].sort()).toEqual(["2027-06-05", "2027-06-06"]);
    expect(maxCheckOut("2027-06-02", blocked, "2027-06-30")).toBe("2027-06-05");
    expect(maxCheckOut("2027-06-05", blocked, "2027-06-30")).toBeNull();
    expect(maxCheckOut("2027-06-07", blocked, "2027-06-30")).toBe("2027-06-30");
  });
});

describe("détection de conflits (synchro iCal)", () => {
  it("signale une réservation site qui chevauche une réservation Airbnb d'une unité liée", () => {
    const conflicts = detectConflicts(
      [occ(S1, "2027-07-01", "2027-07-05"), occ(VILLA, "2027-07-04", "2027-07-10", "airbnb"), occ(S3, "2027-08-01", "2027-08-02")],
      index,
    );
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].a.unit_id).toBe(S1);
    expect(conflicts[0].b.source).toBe("airbnb");
  });
  it("ignore les unités sans chambre commune", () => {
    expect(detectConflicts([occ(S12, "2027-07-01", "2027-07-05"), occ(S3, "2027-07-01", "2027-07-05", "booking_com")], index)).toHaveLength(0);
  });
});

describe("prix", () => {
  it("Thiès : 18 000 / nuit, 15 000 / nuit dès 3 nuits (sur tout le séjour)", () => {
    expect(quote(T1, "2027-01-01", "2027-01-02", fixtureRates)).toMatchObject({ ok: true, total: 18000 });
    expect(quote(T1, "2027-01-01", "2027-01-03", fixtureRates)).toMatchObject({ ok: true, total: 36000 });
    expect(quote(T1, "2027-01-01", "2027-01-04", fixtureRates)).toMatchObject({ ok: true, total: 45000 });
    expect(quote(T1, "2027-01-01", "2027-01-08", fixtureRates)).toMatchObject({ ok: true, total: 105000 });
  });

  it("Saly : chambres et combinaisons à la nuit", () => {
    expect(quote(S1, "2027-01-01", "2027-01-03", fixtureRates)).toMatchObject({ total: 60000 });
    expect(quote(S12, "2027-01-01", "2027-01-03", fixtureRates)).toMatchObject({ total: 100000 });
    expect(quote(S3, "2027-01-01", "2027-01-02", fixtureRates)).toMatchObject({ total: 35000 });
    expect(quote(S123, "2027-01-01", "2027-01-02", fixtureRates)).toMatchObject({ total: 75000 });
  });

  it("villa entière : semaine, prorata, mois ; pas de tarif sous 7 nuits", () => {
    expect(quote(VILLA, "2027-01-01", "2027-01-04", fixtureRates)).toMatchObject({ ok: false, reason: "NO_RATE" });
    expect(quote(VILLA, "2027-01-01", "2027-01-08", fixtureRates)).toMatchObject({ ok: true, total: 350000 });
    expect(quote(VILLA, "2027-01-01", "2027-01-15", fixtureRates)).toMatchObject({ ok: true, total: 700000 });
    expect(quote(VILLA, "2027-01-01", "2027-01-11", fixtureRates)).toMatchObject({ ok: true, total: 500000 });
    expect(quote(VILLA, "2027-01-01", "2027-01-31", fixtureRates)).toMatchObject({ ok: true, total: 850000 });
    expect(minStay(VILLA, fixtureRates)).toBe(7);
  });

  it("villa entière : plafonnée au tarif mois — prix = min(prorata semaine, tarif mois)", () => {
    const villa = (n: number) => quote(VILLA, "2027-01-01", addDays("2027-01-01", n), fixtureRates);
    expect(villa(7)).toMatchObject({ ok: true, total: 350000 });
    expect(villa(7)).not.toHaveProperty("capped_at");
    expect(villa(17)).toMatchObject({ total: 850000 }); // 350 000 × 17/7 = 850 000
    expect(villa(18)).toMatchObject({ total: 850000, capped_at: { nights: 30, total: 850000 } });
    expect(villa(28)).toMatchObject({ total: 850000, capped_at: { nights: 30 } });
    expect(villa(29)).toMatchObject({ total: 850000, capped_at: { nights: 30 } });
    expect(villa(30)).toMatchObject({ total: 850000 });
    expect(villa(30)).not.toHaveProperty("capped_at");
  });

  it("le prix ne baisse jamais quand le séjour s'allonge (toutes unités, 1 à 75 nuits)", () => {
    for (const u of fixtureUnits) {
      let previous = 0;
      for (let n = 1; n <= 75; n++) {
        const q = quote(u.id, "2027-01-01", addDays("2027-01-01", n), fixtureRates);
        if (!q.ok) continue;
        expect(q.total, `${u.slug} ${n} nuits`).toBeGreaterThanOrEqual(previous);
        previous = q.total;
      }
    }
  });

  it("le plafond ne s'applique pas quand le séjour plus long est plus cher (Thiès 2 nuits)", () => {
    expect(quote(T1, "2027-01-01", "2027-01-03", fixtureRates)).not.toHaveProperty("capped_at");
  });

  it("dates invalides", () => {
    expect(quote(T1, "2027-01-03", "2027-01-01", fixtureRates)).toMatchObject({ ok: false, reason: "INVALID_DATES" });
    expect(quote(T1, "nope", "2027-01-01", fixtureRates)).toMatchObject({ ok: false, reason: "INVALID_DATES" });
  });

  it("tarif saisonnier : découpe nuit par nuit selon la période de validité", () => {
    const rates: Rate[] = [
      ...fixtureRates.filter((r) => r.unit_id === S1),
      {
        id: "haute-saison",
        unit_id: S1,
        label: "Haute saison",
        amount: 40000,
        period: "night",
        min_nights: 1,
        max_nights: null,
        valid_from: "2027-12-20",
        valid_to: "2027-12-31",
        priority: 10,
        is_active: true,
      },
    ];
    const q = quote(S1, "2027-12-30", "2028-01-02", rates);
    expect(q).toMatchObject({ ok: true, total: 40000 * 2 + 30000 });
    if (q.ok) expect(q.lines).toHaveLength(2);
  });

  it("les tarifs inactifs sont ignorés ; unité sans tarif non réservable", () => {
    const inactive = fixtureRates.map((r) => (r.unit_id === S3 ? { ...r, is_active: false } : r));
    expect(quote(S3, "2027-01-01", "2027-01-02", inactive)).toMatchObject({ ok: false, reason: "NO_RATE" });
    expect(quote(THOUSE, "2027-01-01", "2027-01-02", fixtureRates)).toMatchObject({ ok: false, reason: "NO_RATE" });
  });

  it("max_nights limite un tarif", () => {
    const rates: Rate[] = [
      { ...fixtureRates[0], id: "court", unit_id: S1, amount: 1000, max_nights: 2, priority: 5 },
      { ...fixtureRates[0], id: "base", unit_id: S1, amount: 2000 },
    ];
    expect(quote(S1, "2027-01-01", "2027-01-03", rates)).toMatchObject({ total: 2000 });
    expect(quote(S1, "2027-01-01", "2027-01-04", rates)).toMatchObject({ total: 6000 });
  });
});
