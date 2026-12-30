// Toutes les heures : expire les demandes non payées (équivalent du cron de vercel.json).
import { callCron } from "../cron.mjs";

export default function run() {
  return callCron("/api/cron/expire-bookings");
}
export const config = { schedule: "0 * * * *" };
