/**
 * Génère supabase/seed.sql à partir de src/lib/data/fixtures.ts.
 * Usage : npm run seed:generate
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  fixtureCombinations,
  fixtureProperties,
  fixtureRates,
  fixtureSettings,
  fixtureUnits,
} from "../src/lib/data/fixtures.ts";

const lit = (v: unknown): string => {
  if (v === null || v === undefined) return "null";
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  if (Array.isArray(v)) return `array[${v.map(lit).join(", ")}]::text[]`;
  if (typeof v === "object") return `${lit(JSON.stringify(v))}::jsonb`;
  return `'${String(v).replace(/'/g, "''")}'`;
};

function insert(table: string, rows: Record<string, unknown>[], conflict: string): string {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  const values = rows.map((r) => `  (${cols.map((c) => lit(r[c])).join(", ")})`).join(",\n");
  return `insert into ${table} (${cols.join(", ")}) values\n${values}\non conflict ${conflict} do nothing;\n`;
}

// ical_token est un secret : celui des fixtures (démo) est devinable, la base en génère un aléatoire.
const unitRows = fixtureUnits.map((u) =>
  Object.fromEntries(Object.entries(u).filter(([key]) => key !== "ical_token")),
);

const sql = [
  "-- Généré par scripts/generate-seed.ts — ne pas modifier à la main.",
  insert("properties", fixtureProperties as unknown as Record<string, unknown>[], "(id)"),
  insert("units", unitRows, "(id)"),
  insert("unit_combinations", fixtureCombinations as unknown as Record<string, unknown>[], "(bundle_id, room_id)"),
  insert("rates", fixtureRates as unknown as Record<string, unknown>[], "(id)"),
  "insert into site_settings (key, value, is_public) values\n" +
    Object.entries(fixtureSettings)
      .map(([key, s]) => `  (${lit(key)}, ${lit(JSON.stringify(s.value))}::jsonb, ${s.is_public})`)
      .join(",\n") +
    "\non conflict (key) do nothing;\n",
].join("\n");

const out = fileURLToPath(new URL("../supabase/seed.sql", import.meta.url));
writeFileSync(out, sql);
console.log(`seed écrit : ${out}`);
