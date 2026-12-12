/**
 * Données de départ — source unique pour :
 *  - `supabase/seed.sql` (généré par `npm run seed:generate`)
 *  - le mode démo (site sans Supabase configuré).
 *
 * Règle : aucune information non confirmée n'est inventée. Les champs inconnus restent `null`
 * ou vides et sont à compléter depuis le dashboard (cf. contexte §11).
 */
import type { Property, Rate, Unit, UnitCombination } from "@/lib/types";

const P_THIES = "11111111-1111-4111-8111-111111111111";
const P_SALY = "22222222-2222-4222-8222-222222222222";

const id = (prefix: string, n: number) =>
  `${prefix}-0000-4000-8000-${String(n).padStart(12, "0")}`;

export const fixtureProperties: Property[] = [
  {
    id: P_THIES,
    slug: "thies",
    name: "Résidence Tabara",
    city: "Thiès",
    address: "466 Route de Fandène, Cité Ouvrière Ballabey",
    postal_code: "21002",
    country_code: "SN",
    lat: 14.7968926,
    lng: -16.9082577,
    whatsapp: null,
    email: null,
    check_in_from: "15:00",
    check_in_until: "22:00",
    check_out_from: "08:00",
    check_out_until: "12:00",
    content: {
      fr: {
        tagline: "Maison d'hôtes à Thiès — calme, sécurisée et chaleureuse",
        description:
          "Au cœur du quartier Thiès-Nord, la Résidence Tabara vous accueille dans une maison de quatre chambres, chacune équipée d'un grand lit king-size. Sur place, un salon commun, un coin cuisine équipé, un jardin et un parking gardé la nuit.\n\nAvec son accès facile à la ville, c'est une bonne adresse pour une étape comme pour un séjour plus long, en famille, entre amis ou pour le travail.",
        rules: "Non-fumeur · Animaux non admis · Pas de fêtes",
      },
      en: {
        tagline: "Guesthouse in Thiès — quiet, secure and welcoming",
        description:
          "In the heart of the Thiès-Nord neighbourhood, Résidence Tabara welcomes you to a four-bedroom house, each room with a king-size bed. On site you will find a shared lounge, an equipped kitchenette, a garden and parking guarded at night.\n\nWith easy access to the city, it works well for a stopover or a longer stay, with family, friends or for work.",
        rules: "No smoking · No pets · No parties",
      },
    },
    amenities: ["wifi", "air_conditioning", "tv", "workspace", "kitchen", "free_parking", "night_guard", "garden", "self_check_in", "room_lock", "smoke_detector", "outdoor_cameras"],
    is_published: true,
    sort_order: 1,
  },
  {
    id: P_SALY,
    slug: "saly",
    name: "Villa Tabara",
    city: "Saly",
    address: null, // ⚠️ à fournir par le client
    postal_code: null,
    country_code: "SN",
    lat: 14.4426403,
    lng: -17.0208702,
    whatsapp: null,
    email: null,
    check_in_from: "15:00",
    check_in_until: null,
    check_out_from: null,
    check_out_until: "12:00",
    content: {"fr": {"tagline": "Villa avec piscine à Saly, à quelques pas de la plage", "description": "La Villa Tabara se trouve dans une résidence pleine de verdure, à quelques pas de la plage et à 5 minutes du centre de Saly. Elle compte trois chambres, deux au rez-de-chaussée et une en mezzanine, un séjour, une cuisine équipée, une piscine et une terrasse.\n\nLouez une chambre, plusieurs, ou la villa entière à la semaine ou au mois.", "rules": "Pas de fêtes · Calme de 21h à 10h · Un chien accepté, sur demande", "extras": "électricité et climatisation, à régler en supplément", "nearby": "Restaurant Can Sirere | 6 min à pied\nRestaurant Le Petit Zing | 8 min à pied\nGolf de Saly | 9 min à pied\nVillage artisanal | 11 min à pied\nRestaurant Le Bambou | 13 min à pied\nMusée Khelcom | 2 min en voiture"}, "en": {"tagline": "Villa with pool in Saly, a few steps from the beach", "description": "Villa Tabara sits in a leafy residence, a few steps from the beach and 5 minutes from the centre of Saly. It has three bedrooms, two on the ground floor and one on the mezzanine, a living room, an equipped kitchen, a pool and a terrace.\n\nBook one room, several, or the whole villa by the week or month.", "rules": "No parties · Quiet from 9 pm to 10 am · One dog welcome, on request", "extras": "electricity and air conditioning, charged separately", "nearby": "Can Sirere restaurant | 6 min walk\nLe Petit Zing restaurant | 8 min walk\nSaly golf course | 9 min walk\nCraft village | 11 min walk\nLe Bambou restaurant | 13 min walk\nKhelcom museum | 2 min by car"}},
    amenities: ["pool", "sea_view", "wifi", "air_conditioning", "full_kitchen", "terrace", "tv", "free_parking", "garden", "balcony", "washing_machine", "fan", "safety_detectors"],
    is_published: true,
    sort_order: 2,
  },
];

const U = (n: number) => id("aaaaaaaa", n);

function room(n: number, property_id: string, slug: string, fr: string, en: string, sort: number, extra: Partial<Unit> = {}): Unit {
  return {
    id: U(n),
    property_id,
    slug,
    kind: "room",
    name: { fr, en },
    description: {},
    bed_info: {},
    max_guests: 2,
    is_active: true,
    sort_order: sort,
    ical_token: id("cccccccc", n),
    ...extra,
  };
}

function bundle(n: number, property_id: string, slug: string, fr: string, en: string, sort: number, extra: Partial<Unit> = {}): Unit {
  return { ...room(n, property_id, slug, fr, en, sort), kind: "bundle", ...extra };
}

const kingBed = { fr: "1 lit king-size (matelas d'appoint possible)", en: "1 king-size bed (extra floor mattress possible)" };

const roomComfort = {
  fr: "Climatisation, télévision connectée et grands placards",
  en: "Air conditioning, smart TV and large wardrobes",
};
const largeBed = { fr: "1 grand lit", en: "1 large double bed" };

export const fixtureUnits: Unit[] = [
  // Thiès : 4 chambres + « maison entière » (désactivée tant que le mode de location n'est pas confirmé)
  room(1, P_THIES, "chambre-1", "Chambre 1", "Bedroom 1", 1, { bed_info: kingBed, description: roomComfort }),
  room(2, P_THIES, "chambre-2", "Chambre 2", "Bedroom 2", 2, { bed_info: kingBed, description: roomComfort }),
  room(3, P_THIES, "chambre-3", "Chambre 3", "Bedroom 3", 3, { bed_info: kingBed, description: roomComfort }),
  room(4, P_THIES, "chambre-4", "Chambre 4", "Bedroom 4", 4, { bed_info: kingBed, description: roomComfort }),
  bundle(5, P_THIES, "maison-entiere", "Maison entière (4 chambres)", "Whole house (4 bedrooms)", 5, { max_guests: 8, is_active: false }),

  // Saly : chambres 1 et 2 (RDC), chambre 3 (mezzanine) + combinaisons
  room(11, P_SALY, "chambre-1", "Chambre 1 (rez-de-chaussée)", "Bedroom 1 (ground floor)", 1, { bed_info: largeBed }),
  room(12, P_SALY, "chambre-2", "Chambre 2 (rez-de-chaussée)", "Bedroom 2 (ground floor)", 2, { bed_info: largeBed }),
  room(13, P_SALY, "chambre-3", "Chambre 3 (mezzanine)", "Bedroom 3 (mezzanine)", 3, { bed_info: { fr: "1 lit double", en: "1 double bed" } }),
  bundle(14, P_SALY, "chambres-1-2", "Chambres 1 + 2", "Bedrooms 1 + 2", 4, { max_guests: 4 }),
  bundle(15, P_SALY, "trois-chambres", "Les 3 chambres", "All 3 bedrooms", 5, { max_guests: 6 }),
  bundle(16, P_SALY, "villa-entiere", "Villa entière", "Whole villa", 6, {
    max_guests: 7,
    bed_info: { fr: "3 lits doubles et 1 lit simple dans le séjour", en: "3 double beds and 1 single bed in the living room" },
  }),
];

export const fixtureCombinations: UnitCombination[] = [
  ...[1, 2, 3, 4].map((n) => ({ bundle_id: U(5), room_id: U(n) })),
  { bundle_id: U(14), room_id: U(11) },
  { bundle_id: U(14), room_id: U(12) },
  ...[11, 12, 13].map((n) => ({ bundle_id: U(15), room_id: U(n) })),
  ...[11, 12, 13].map((n) => ({ bundle_id: U(16), room_id: U(n) })),
];

let rateN = 0;
function rate(unit: number, amount: number, extra: Partial<Rate> = {}): Rate {
  rateN += 1;
  return {
    id: id("bbbbbbbb", rateN),
    unit_id: U(unit),
    label: null,
    amount,
    period: "night",
    min_nights: 1,
    max_nights: null,
    valid_from: null,
    valid_to: null,
    priority: 0,
    is_active: true,
    ...extra,
  };
}

export const fixtureRates: Rate[] = [
  // Thiès : 18 000 / nuit ; 15 000 / nuit dès 3 nuits
  ...[1, 2, 3, 4].flatMap((n) => [
    rate(n, 18000, { label: "Nuit" }),
    rate(n, 15000, { label: "Dès 3 nuits", min_nights: 3 }),
  ]),
  // Saly
  rate(11, 30000, { label: "Nuit" }),
  rate(12, 30000, { label: "Nuit" }),
  rate(13, 35000, { label: "Nuit" }),
  rate(14, 50000, { label: "Nuit" }),
  rate(15, 75000, { label: "Nuit" }),
  rate(16, 350000, { label: "Semaine", period: "week", min_nights: 7 }),
  rate(16, 850000, { label: "Mois (30 nuits)", period: "month", min_nights: 30 }),
];

export const fixtureSettings: Record<string, { value: unknown; is_public: boolean }> = {
  pending_expiry_hours: { value: 48, is_public: false },
  // ⚠️ RIB à recevoir du client — à saisir dans le dashboard
  bank_details: { value: { holder: null, bank: null, iban: null, rib: null, bic: null, note: null }, is_public: false },
  // Numéro WhatsApp au format international sans « + » (ex. 221770000000)
  whatsapp: { value: null, is_public: true },
};
