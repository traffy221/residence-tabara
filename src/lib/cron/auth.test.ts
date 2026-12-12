import { afterEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";

const req = (auth?: string) =>
  ({ headers: new Headers(auth ? { authorization: auth } : {}) }) as unknown as NextRequest;

async function load(env: Record<string, string | undefined>) {
  vi.resetModules();
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v as string);
  return (await import("./auth")).isCronAuthorized;
}

const SUPABASE = {
  NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon",
  SUPABASE_SERVICE_ROLE_KEY: "service",
};
const NO_SUPABASE = { NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_ANON_KEY: "", SUPABASE_SERVICE_ROLE_KEY: "" };

afterEach(() => vi.unstubAllEnvs());

describe("CRON_SECRET (fail-closed)", () => {
  it("production configurée : bon secret accepté, mauvais / absent refusés", async () => {
    const ok = await load({ ...SUPABASE, NODE_ENV: "production", CRON_SECRET: "s3cret" });
    expect(ok(req("Bearer s3cret"))).toBe(true);
    expect(ok(req("Bearer wrong"))).toBe(false);
    expect(ok(req("s3cret"))).toBe(false);
    expect(ok(req())).toBe(false);
  });

  it("production sans CRON_SECRET : tout est refusé", async () => {
    const ok = await load({ ...SUPABASE, NODE_ENV: "production", CRON_SECRET: "" });
    expect(ok(req())).toBe(false);
    expect(ok(req("Bearer "))).toBe(false);
  });

  it("production sans Supabase : refusé même avec le bon secret", async () => {
    const ok = await load({ ...NO_SUPABASE, NODE_ENV: "production", CRON_SECRET: "s3cret" });
    expect(ok(req("Bearer s3cret"))).toBe(false);
  });

  it("démo locale (développement, sans secret) : autorisé pour tester", async () => {
    const ok = await load({ ...NO_SUPABASE, NODE_ENV: "development", CRON_SECRET: "" });
    expect(ok(req())).toBe(true);
  });
});
