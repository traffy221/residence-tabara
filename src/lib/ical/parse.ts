/** Lecture des flux iCal des plateformes (Airbnb, Booking, Abritel) — pur, testable. */
import ical, { type DateWithTimeZone } from "node-ical";
import { addDays, isISODate } from "@/lib/engine/dates";
import type { ISODate } from "@/lib/types";

export interface ParsedEvent {
  uid: string;
  start_date: ISODate;
  end_date: ISODate;
  summary: string | null;
}

/** Suffixe des UID des événements exportés par ce site (évite de réimporter nos propres réservations). */
export const OWN_UID_SUFFIX = "@residence-tabara";

function toISODate(d: DateWithTimeZone): ISODate | null {
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) return null;
  if (d.dateOnly) {
    // Date « flottante » : node-ical la crée à minuit heure locale du serveur.
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }
  // Date-heure : Dakar = UTC+0 toute l'année.
  return d.toISOString().slice(0, 10);
}

export function parseIcs(text: string, opts: { from?: ISODate; to?: ISODate } = {}): ParsedEvent[] {
  const data = ical.sync.parseICS(text);
  const events: ParsedEvent[] = [];
  for (const item of Object.values(data)) {
    if (!item || item.type !== "VEVENT") continue;
    if (item.status === "CANCELLED") continue;
    const uid = String(item.uid ?? "");
    if (!uid || uid.endsWith(OWN_UID_SUFFIX)) continue;
    const start = toISODate(item.start as DateWithTimeZone);
    if (!start || !isISODate(start)) continue;
    let end = item.end ? toISODate(item.end as DateWithTimeZone) : null;
    if (!end || end <= start) end = addDays(start, 1);
    if (opts.from && end <= opts.from) continue;
    if (opts.to && start >= opts.to) continue;
    const summary = typeof item.summary === "string" ? item.summary : (item.summary as { val?: string } | undefined)?.val ?? null;
    events.push({ uid, start_date: start, end_date: end, summary: summary ? summary.slice(0, 200) : null });
  }
  // UID dupliqués (récurrences) : on garde le premier.
  const seen = new Set<string>();
  return events.filter((e) => (seen.has(e.uid) ? false : (seen.add(e.uid), true)));
}
