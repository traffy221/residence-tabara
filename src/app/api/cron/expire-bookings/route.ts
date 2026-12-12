import { NextResponse, type NextRequest } from "next/server";
import { isCronAuthorized } from "@/lib/cron/auth";
import { expirePendingBookings } from "@/lib/data/bookings";
import { sendBookingStatusEmail } from "@/lib/email/send";

export const dynamic = "force-dynamic";

/** Expire les demandes non payées après le délai (48 h par défaut) et prévient les clients. */
export async function GET(request: NextRequest) {
  if (!isCronAuthorized(request)) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const expired = await expirePendingBookings();
  await Promise.all(expired.map((b) => sendBookingStatusEmail(b, "expired")));
  return NextResponse.json({ expired: expired.map((b) => b.reference) });
}
