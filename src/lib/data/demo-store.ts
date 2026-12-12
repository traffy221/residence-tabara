import "server-only";
/**
 * Stockage en mémoire pour le mode démo (aucune variable Supabase).
 * Les données sont perdues au redémarrage. Ne jamais utiliser en production.
 */
import { randomBytes, randomUUID } from "node:crypto";
import type { Block, Booking, ExternalCalendar, ExternalEvent, Media, Property, Rate, Unit, UnitCombination } from "@/lib/types";
import { demoSamples } from "./demo-samples";
import { fixtureCombinations, fixtureProperties, fixtureRates, fixtureSettings, fixtureUnits } from "./fixtures";

interface DemoStore {
  properties: Property[];
  units: Unit[];
  combinations: UnitCombination[];
  rates: Rate[];
  bookings: Booking[];
  blocks: Block[];
  calendars: ExternalCalendar[];
  events: ExternalEvent[];
  media: Media[];
  settings: Map<string, { value: unknown; is_public: boolean }>;
}

const g = globalThis as unknown as { __tabaraDemo?: DemoStore };

export function demo(): DemoStore {
  if (!g.__tabaraDemo) {
    g.__tabaraDemo = {
      properties: structuredClone(fixtureProperties),
      units: structuredClone(fixtureUnits),
      combinations: structuredClone(fixtureCombinations),
      rates: structuredClone(fixtureRates),
      ...demoSamples(fixtureUnits),
      media: [],
      settings: new Map(Object.entries(structuredClone(fixtureSettings))),
    };
  }
  return g.__tabaraDemo;
}

export const demoId = () => randomUUID();
export const demoToken = () => randomBytes(16).toString("hex");
export const demoReference = () => `TAB-${randomBytes(3).toString("hex").toUpperCase()}`;
