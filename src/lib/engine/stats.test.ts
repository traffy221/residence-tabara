import { describe, expect, it } from "vitest";
import { fixtureCombinations, fixtureUnits } from "@/lib/data/fixtures";
import { buildRoomIndex, isStay, occupiedRooms, revenueByMonth, type Occupancy } from "@/lib/engine";

const index = buildRoomIndex(fixtureUnits, fixtureCombinations);
const id = (n: number) => fixtureUnits.find((u) => u.id.endsWith(`0000000000${n}`))!.id;
const rooms = [id(11), id(12), id(13)];
const occ = (unit: number, start_date: string, end_date: string, extra: Partial<Occupancy> = {}): Occupancy => ({ unit_id: id(unit), start_date, end_date, source: "booking", ...extra });

describe("occupiedRooms", () => {
  it("compte toutes les chambres d'une formule, sans les compter deux fois", () => {
    const r = occupiedRooms(rooms, "2027-01-01", "2027-01-05", [occ(16, "2026-12-30", "2027-01-03"), occ(11, "2027-01-02", "2027-01-04")], index);
    expect([...r.values()]).toEqual([3, 3, 1, 0]);
  });
  it("ignore les blocages et les dates fermées sur Airbnb", () => {
    const closed = occ(11, "2027-01-01", "2027-01-03", { source: "airbnb", label: "Airbnb (Not available)" });
    expect(isStay(closed)).toBe(false);
    const r = occupiedRooms(rooms, "2027-01-01", "2027-01-03", [closed, occ(12, "2027-01-01", "2027-01-03", { source: "block" })], index);
    expect([...r.values()]).toEqual([0, 0]);
  });
});

describe("revenueByMonth", () => {
  it("ne retient que les réservations confirmées de l'année, au mois d'arrivée", () => {
    const b = (status: "confirmed" | "cancelled", check_in: string, total_amount: number) => ({ status, check_in, nights: 2, total_amount });
    const m = revenueByMonth(2027, [b("confirmed", "2027-03-30", 50000), b("confirmed", "2027-03-02", 30000), b("cancelled", "2027-03-05", 9), b("confirmed", "2026-03-05", 9)]);
    expect(m).toHaveLength(12);
    expect(m[2]).toEqual({ month: "2027-03", amount: 80000, nights: 4, bookings: 2 });
    expect(m.reduce((s, x) => s + x.amount, 0)).toBe(80000);
  });
});
