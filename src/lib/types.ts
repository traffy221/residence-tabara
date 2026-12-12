/** Types métier partagés (miroir du schéma SQL). */

export type Locale = "fr" | "en";
export type Localized = Partial<Record<Locale, string>>;

export type UnitKind = "room" | "bundle";
export type RatePeriod = "night" | "week" | "month";
export type BookingStatus = "pending_payment" | "confirmed" | "cancelled" | "expired";
export type CalendarSource = "airbnb" | "booking" | "abritel" | "other";

/** ISO date "YYYY-MM-DD" (sans heure). */
export type ISODate = string;

export interface PropertyContent {
  tagline?: string;
  description?: string;
  rules?: string;
  /** Ce qui n'est pas compris dans le prix (affiché aussi sur la page de réservation). */
  extras?: string;
  /** Lieux proches, un par ligne : « Lieu | durée ». */
  nearby?: string;
}

export interface Property {
  id: string;
  slug: string;
  name: string;
  city: string;
  address: string | null;
  postal_code: string | null;
  country_code: string;
  lat: number | null;
  lng: number | null;
  whatsapp: string | null;
  email: string | null;
  check_in_from: string | null;
  check_in_until: string | null;
  check_out_from: string | null;
  check_out_until: string | null;
  content: Partial<Record<Locale, PropertyContent>>;
  amenities: string[];
  is_published: boolean;
  sort_order: number;
}

export interface Unit {
  id: string;
  property_id: string;
  slug: string;
  kind: UnitKind;
  name: Localized;
  description: Localized;
  bed_info: Localized;
  max_guests: number;
  is_active: boolean;
  sort_order: number;
  /** Secret de l'export iCal : ne jamais transmettre à un composant client public. */
  ical_token: string;
}

/** Unité telle qu'exposée au navigateur. */
export type PublicUnit = Pick<Unit, "id" | "property_id" | "slug" | "name" | "description" | "bed_info" | "max_guests">;

export interface UnitCombination {
  bundle_id: string;
  room_id: string;
}

export interface Rate {
  id: string;
  unit_id: string;
  label: string | null;
  amount: number;
  period: RatePeriod;
  min_nights: number;
  max_nights: number | null;
  valid_from: ISODate | null;
  valid_to: ISODate | null;
  priority: number;
  is_active: boolean;
}

export interface Booking {
  id: string;
  reference: string;
  access_token: string;
  property_id: string;
  unit_id: string;
  check_in: ISODate;
  check_out: ISODate;
  nights: number;
  guests: number;
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  message: string | null;
  locale: Locale;
  status: BookingStatus;
  total_amount: number;
  currency: string;
  price_breakdown: unknown;
  payment_method: string;
  expires_at: string | null;
  paid_at: string | null;
  cancelled_at: string | null;
  cancel_reason: string | null;
  admin_notes: string | null;
  created_at: string;
}

export interface Block {
  id: string;
  unit_id: string;
  start_date: ISODate;
  end_date: ISODate;
  reason: string | null;
  created_at?: string;
}

export interface ExternalCalendar {
  id: string;
  unit_id: string;
  source: CalendarSource;
  url: string;
  is_active: boolean;
  last_synced_at: string | null;
  last_status: string | null;
  last_error: string | null;
}

export interface ExternalEvent {
  id: string;
  calendar_id: string;
  unit_id: string;
  uid: string;
  start_date: ISODate;
  end_date: ISODate;
  summary: string | null;
}

export interface Media {
  id: string;
  property_id: string;
  unit_id: string | null;
  storage_path: string;
  alt: Localized;
  sort_order: number;
}

export interface BankDetails {
  holder?: string | null;
  bank?: string | null;
  iban?: string | null;
  rib?: string | null;
  bic?: string | null;
  note?: string | null;
}
