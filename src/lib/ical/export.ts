/** Génération du flux iCal d'une unité (importé par Airbnb / Booking / Abritel) — pur. */
import type { Occupancy } from "@/lib/engine/availability";
import { OWN_UID_SUFFIX } from "./parse";

const fold = (line: string) => {
  // RFC 5545 : lignes de 75 octets max, continuation par CRLF + espace.
  const out: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    out.push(rest.slice(0, 74));
    rest = ` ${rest.slice(74)}`;
  }
  out.push(rest);
  return out.join("\r\n");
};

const escapeText = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
const icsDate = (d: string) => d.replace(/-/g, "");

export function buildIcs(opts: { calendarName: string; occupancies: Occupancy[]; now?: Date }): string {
  const stamp = (opts.now ?? new Date()).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Residence Tabara//Reservations//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(opts.calendarName)}`,
  ];
  for (const o of opts.occupancies) {
    const uid = `${o.source}-${o.ref_id ?? `${o.unit_id}-${o.start_date}`}${OWN_UID_SUFFIX}`;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${uid}`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${icsDate(o.start_date)}`,
      `DTEND;VALUE=DATE:${icsDate(o.end_date)}`,
      // Aucune donnée personnelle dans le flux public.
      `SUMMARY:${o.source === "block" ? "Indisponible" : "Réservé"}`,
      "TRANSP:OPAQUE",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
