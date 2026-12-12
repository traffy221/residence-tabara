import "server-only";
/** Import des flux iCal externes vers external_events (cron + bouton du dashboard). */
import { demo, demoId } from "@/lib/data/demo-store";
import { addDays, todayInDakar } from "@/lib/engine/dates";
import { isDemoMode } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/server";
import type { ExternalCalendar } from "@/lib/types";
import { parseIcs, type ParsedEvent } from "./parse";

const MAX_BYTES = 2 * 1024 * 1024;
const TIMEOUT_MS = 15_000;

export interface SyncResult {
  calendar_id: string;
  ok: boolean;
  events?: number;
  error?: string;
}

export async function fetchIcs(url: string): Promise<string> {
  if (!/^https:\/\//.test(url)) throw new Error("URL non https");
  const res = await fetch(url, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { "User-Agent": "ResidenceTabara-iCalSync/1.0", Accept: "text/calendar, text/plain, */*" },
    redirect: "follow",
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const len = Number(res.headers.get("content-length") ?? 0);
  if (len > MAX_BYTES) throw new Error("Flux trop volumineux");
  const text = await res.text();
  if (text.length > MAX_BYTES) throw new Error("Flux trop volumineux");
  if (!text.includes("BEGIN:VCALENDAR")) throw new Error("Réponse qui n'est pas un calendrier iCal");
  return text;
}

async function saveEvents(cal: ExternalCalendar, events: ParsedEvent[]) {
  if (isDemoMode) {
    const s = demo();
    s.events = s.events.filter((e) => e.calendar_id !== cal.id);
    s.events.push(...events.map((e) => ({ ...e, id: demoId(), calendar_id: cal.id, unit_id: cal.unit_id })));
    return;
  }
  const db = createServiceClient();
  if (events.length) {
    const { error } = await db.from("external_events").upsert(
      events.map((e) => ({ ...e, calendar_id: cal.id, unit_id: cal.unit_id, updated_at: new Date().toISOString() })),
      { onConflict: "calendar_id,uid" },
    );
    if (error) throw new Error(error.message);
  }
  // Supprime les événements disparus du flux (annulations).
  let del = db.from("external_events").delete().eq("calendar_id", cal.id);
  if (events.length) del = del.not("uid", "in", `(${events.map((e) => `"${e.uid.replace(/"/g, '\\"')}"`).join(",")})`);
  const { error } = await del;
  if (error) throw new Error(error.message);
}

async function saveStatus(cal: ExternalCalendar, result: SyncResult) {
  const patch = {
    last_synced_at: new Date().toISOString(),
    last_status: result.ok ? `ok (${result.events} événement(s))` : "erreur",
    last_error: result.ok ? null : result.error ?? null,
  };
  if (isDemoMode) {
    const c = demo().calendars.find((x) => x.id === cal.id);
    if (c) Object.assign(c, patch);
    return;
  }
  await createServiceClient().from("external_calendars").update(patch).eq("id", cal.id);
}

export async function syncCalendar(cal: ExternalCalendar): Promise<SyncResult> {
  let result: SyncResult;
  try {
    const from = addDays(todayInDakar(), -1);
    const events = parseIcs(await fetchIcs(cal.url), { from, to: addDays(from, 730) });
    await saveEvents(cal, events);
    result = { calendar_id: cal.id, ok: true, events: events.length };
  } catch (e) {
    // En cas d'échec, on conserve les événements précédents (prudence anti-double réservation).
    result = { calendar_id: cal.id, ok: false, error: (e as Error).message.slice(0, 300) };
  }
  await saveStatus(cal, result);
  return result;
}

export async function syncAllCalendars(): Promise<SyncResult[]> {
  let calendars: ExternalCalendar[];
  if (isDemoMode) calendars = demo().calendars.filter((c) => c.is_active);
  else {
    const { data, error } = await createServiceClient().from("external_calendars").select("*").eq("is_active", true);
    if (error) throw new Error(error.message);
    calendars = (data ?? []) as ExternalCalendar[];
  }
  const results: SyncResult[] = [];
  // Séquentiel par petits lots pour ménager les plateformes.
  for (let i = 0; i < calendars.length; i += 4) {
    results.push(...(await Promise.all(calendars.slice(i, i + 4).map(syncCalendar))));
  }
  return results;
}
