import { describe, expect, it } from "vitest";
import { buildIcs } from "./export";
import { OWN_UID_SUFFIX, parseIcs } from "./parse";

const AIRBNB = [
  "BEGIN:VCALENDAR",
  "PRODID:-//Airbnb Inc//Hosting Calendar 1.0//EN",
  "VERSION:2.0",
  "BEGIN:VEVENT",
  "DTEND;VALUE=DATE:20270312",
  "DTSTART;VALUE=DATE:20270309",
  "UID:1418fb94e984-abc@airbnb.com",
  "SUMMARY:Reserved",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTEND;VALUE=DATE:20270402",
  "DTSTART;VALUE=DATE:20270401",
  "UID:blocked-1@airbnb.com",
  "SUMMARY:Airbnb (Not available)",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTSTART:20270501T140000Z",
  "DTEND:20270503T100000Z",
  "UID:timed@booking.com",
  "SUMMARY:CLOSED - Not available",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTSTART;VALUE=DATE:20270601",
  "UID:no-end@abritel.fr",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTSTART;VALUE=DATE:20270701",
  "DTEND;VALUE=DATE:20270705",
  "UID:cancelled@x",
  "STATUS:CANCELLED",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTSTART;VALUE=DATE:20270801",
  "DTEND;VALUE=DATE:20270805",
  `UID:booking-abc${OWN_UID_SUFFIX}`,
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTSTART;VALUE=DATE:20200101",
  "DTEND;VALUE=DATE:20200105",
  "UID:old@airbnb.com",
  "END:VEVENT",
  "END:VCALENDAR",
].join("\r\n");

describe("import iCal", () => {
  const events = parseIcs(AIRBNB, { from: "2027-01-01" });
  const byUid = Object.fromEntries(events.map((e) => [e.uid, e]));

  it("lit les dates « jour entier » (DTEND exclusif)", () => {
    expect(byUid["1418fb94e984-abc@airbnb.com"]).toMatchObject({ start_date: "2027-03-09", end_date: "2027-03-12", summary: "Reserved" });
  });
  it("lit les dates avec heure", () => {
    expect(byUid["timed@booking.com"]).toMatchObject({ start_date: "2027-05-01", end_date: "2027-05-03" });
  });
  it("DTEND manquant = 1 nuit", () => {
    expect(byUid["no-end@abritel.fr"]).toMatchObject({ start_date: "2027-06-01", end_date: "2027-06-02" });
  });
  it("ignore annulés, nos propres événements et le passé", () => {
    expect(byUid["cancelled@x"]).toBeUndefined();
    expect(byUid[`booking-abc${OWN_UID_SUFFIX}`]).toBeUndefined();
    expect(byUid["old@airbnb.com"]).toBeUndefined();
    expect(events).toHaveLength(4);
  });
});

describe("export iCal", () => {
  const ics = buildIcs({
    calendarName: "Villa Tabara — Chambre 1",
    occupancies: [
      { unit_id: "u1", start_date: "2027-03-01", end_date: "2027-03-04", source: "booking", ref_id: "b1", label: "TAB-123" },
      { unit_id: "u2", start_date: "2027-04-01", end_date: "2027-04-02", source: "block", ref_id: "k1" },
    ],
    now: new Date("2027-01-01T10:00:00Z"),
  });

  it("produit un VCALENDAR valide, sans données personnelles", () => {
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("DTSTART;VALUE=DATE:20270301");
    expect(ics).toContain("DTEND;VALUE=DATE:20270304");
    expect(ics).toContain("SUMMARY:Indisponible");
    expect(ics).not.toContain("TAB-123");
  });

  it("est relisible et nos UID sont ignorés à l'import (pas de boucle)", () => {
    expect(parseIcs(ics)).toHaveLength(0);
  });
});
