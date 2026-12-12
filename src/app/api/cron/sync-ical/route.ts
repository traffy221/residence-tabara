import { NextResponse, type NextRequest } from "next/server";
import { isCronAuthorized } from "@/lib/cron/auth";
import { syncAllCalendars } from "@/lib/ical/sync";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Import des calendriers Airbnb / Booking / Abritel (toutes les 30 min via vercel.json). */
export async function GET(request: NextRequest) {
  if (!isCronAuthorized(request)) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const results = await syncAllCalendars();
  return NextResponse.json({ results });
}
