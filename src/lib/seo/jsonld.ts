import { getPathname } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { mediaUrl } from "@/lib/data/catalog";
import { PERIOD_NIGHTS } from "@/lib/engine/pricing";
import { formatTime, t as tr } from "@/lib/format";
import type { Media, Property, Rate, Unit } from "@/lib/types";
import { absoluteUrl } from "./metadata";

const AMENITY_LABELS: Record<string, string> = {
  wifi: "Free Wi-Fi",
  air_conditioning: "Air conditioning",
  tv: "TV",
  workspace: "Workspace",
  kitchen: "Kitchenette",
  free_parking: "Free parking",
  night_guard: "Night security",
  garden: "Garden",
  outdoor_cameras: "Outdoor security cameras",
  pool: "Pool",
  terrace: "Terrace",
  beach_access: "Beach access",
  sea_view: "Sea view",
  full_kitchen: "Full kitchen",
  balcony: "Balcony",
  washing_machine: "Washing machine",
  fan: "Fan",
  safety_detectors: "Smoke and carbon monoxide detectors",
  smoke_detector: "Smoke detector",
  self_check_in: "Self check-in with key box",
  room_lock: "Lock on bedroom door",
  private_bathroom: "Private bathroom",
  gym: "Gym on site",
  restaurant: "Restaurant on site",
};

/**
 * JSON-LD LodgingBusiness. Uniquement des données réelles : pas de note agrégée
 * (avis tiers non éligibles), adresse/horaires omis s'ils ne sont pas renseignés.
 */
export function propertyJsonLd({
  property,
  locale,
  units,
  rates,
  media,
}: {
  property: Property;
  locale: AppLocale;
  units: Unit[];
  rates: Rate[];
  media: Media[];
}) {
  const url = absoluteUrl(getPathname({ href: { pathname: "/[property]", params: { property: property.slug } }, locale }));
  const content = property.content[locale] ?? property.content.fr ?? {};
  const nightly = rates.map((r) => Math.round(r.amount / PERIOD_NIGHTS[r.period]));
  const min = nightly.length ? Math.min(...nightly) : null;
  const max = nightly.length ? Math.max(...nightly) : null;

  return {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    "@id": `${absoluteUrl("/")}#${property.slug}`,
    name: property.name,
    description: content.description,
    url,
    image: media.map((m) => mediaUrl(m.storage_path)),
    telephone: property.whatsapp ? `+${property.whatsapp.replace(/\D/g, "")}` : undefined,
    email: property.email ?? undefined,
    address: {
      "@type": "PostalAddress",
      streetAddress: property.address ?? undefined,
      postalCode: property.postal_code ?? undefined,
      addressLocality: property.city,
      addressCountry: property.country_code,
    },
    geo: property.lat != null && property.lng != null ? { "@type": "GeoCoordinates", latitude: property.lat, longitude: property.lng } : undefined,
    checkinTime: property.check_in_from ? formatTime(property.check_in_from).replace("h", ":") : undefined,
    checkoutTime: property.check_out_until ? formatTime(property.check_out_until).replace("h", ":") : undefined,
    priceRange: min != null ? `${min}–${max} XOF` : undefined,
    currenciesAccepted: "XOF",
    paymentAccepted: "Bank transfer",
    smokingAllowed: /non-fumeur|no smoking/i.test(content.rules ?? "") ? false : undefined,
    petsAllowed: /animaux non admis|no pets/i.test(content.rules ?? "") ? false : /chien accepté|dog welcome/i.test(content.rules ?? "") ? true : undefined,
    numberOfRooms: units.filter((u) => u.kind === "room").length || undefined,
    amenityFeature: property.amenities.map((a) => ({
      "@type": "LocationFeatureSpecification",
      name: AMENITY_LABELS[a] ?? a,
      value: true,
    })),
    containsPlace: units.map((u) => ({
      "@type": u.kind === "room" ? "HotelRoom" : "Accommodation",
      name: tr(u.name, locale),
      occupancy: { "@type": "QuantitativeValue", maxValue: u.max_guests },
    })),
    inLanguage: locale,
  };
}
