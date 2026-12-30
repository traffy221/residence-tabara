// Toutes les 30 minutes : import des calendriers Airbnb, Booking et Abritel (équivalent du cron de vercel.json).
import { callCron } from "../cron.mjs";

export default function run() {
  return callCron("/api/cron/sync-ical");
}
export const config = { schedule: "*/30 * * * *" };
