import "server-only";
import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { env, isDemoAdminOpen, isMisconfiguredProduction } from "@/lib/env";

/**
 * Vercel Cron envoie « Authorization: Bearer $CRON_SECRET ».
 * Fail-closed : sans CRON_SECRET, refus — sauf démo locale (hors production).
 */
export function isCronAuthorized(request: NextRequest): boolean {
  if (isMisconfiguredProduction) return false;
  if (!env.cronSecret) return isDemoAdminOpen;
  const expected = Buffer.from(`Bearer ${env.cronSecret}`);
  const received = Buffer.from(request.headers.get("authorization") ?? "");
  return received.length === expected.length && timingSafeEqual(received, expected);
}
