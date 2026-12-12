import { NextResponse, type NextRequest } from "next/server";
import { getCatalog } from "@/lib/data/catalog";
import { getPublicOccupancy } from "@/lib/data/bookings";
import { addDays, buildRoomIndex, todayInDakar, unavailableNights } from "@/lib/engine";

export const dynamic = "force-dynamic";

/**
 * GET /api/availability?property=saly
 * → { from, to, units: { [unitId]: ["2027-03-01", ...] } } : nuits indisponibles par unité (13 mois).
 * Aucune donnée personnelle.
 */
export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("property");
  const catalog = await getCatalog();
  const property = catalog.properties.find((p) => p.slug === slug && p.is_published);
  if (!property) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  const from = todayInDakar();
  const to = addDays(from, 400);
  const occupancy = await getPublicOccupancy(property.id, from, to);
  const index = buildRoomIndex(catalog.units, catalog.combinations);

  const units: Record<string, string[]> = {};
  for (const u of catalog.units.filter((x) => x.property_id === property.id && x.is_active)) {
    units[u.id] = [...unavailableNights(u.id, from, to, occupancy, index)].sort();
  }
  return NextResponse.json(
    { from, to, units },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
