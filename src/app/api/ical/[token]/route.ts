import { NextResponse, type NextRequest } from "next/server";
import { getCatalog, getOccupancy } from "@/lib/data/catalog";
import { addDays, conflictingUnitIds, buildRoomIndex, todayInDakar, type OccupancySource } from "@/lib/engine";
import { buildIcs } from "@/lib/ical/export";
import { t } from "@/lib/format";

export const dynamic = "force-dynamic";

const FOR_SOURCE: Record<string, OccupancySource> = { airbnb: "airbnb", booking: "booking_com", abritel: "abritel" };

/**
 * GET /api/ical/<ical_token>.ics?for=airbnb
 * Flux iCal d'une unité : réservations du site, blocages et réservations des autres
 * plateformes, y compris celles des unités qui partagent une chambre (combinaisons).
 * `for` exclut les événements importés de cette même plateforme pour cette même unité
 * (évite l'écho de ses propres réservations).
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/ical/[token]">) {
  const { token: raw } = await ctx.params;
  const token = raw.replace(/\.ics$/i, "");
  const catalog = await getCatalog();
  const unit = catalog.units.find((u) => u.ical_token === token);
  if (!unit) return new NextResponse("Not found", { status: 404 });

  const property = catalog.properties.find((p) => p.id === unit.property_id);
  const from = addDays(todayInDakar(), -30);
  const to = addDays(from, 760);
  const related = conflictingUnitIds(unit.id, buildRoomIndex(catalog.units, catalog.combinations));
  const exclude = FOR_SOURCE[request.nextUrl.searchParams.get("for") ?? ""];

  const occupancies = (await getOccupancy(unit.property_id, from, to)).filter(
    (o) => related.has(o.unit_id) && !(exclude && o.source === exclude && o.unit_id === unit.id),
  );

  const body = buildIcs({ calendarName: `${property?.name ?? "Tabara"} — ${t(unit.name, "fr")}`, occupancies });
  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="${unit.slug}.ics"`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
