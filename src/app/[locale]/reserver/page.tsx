import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BookingWidget } from "@/components/booking/BookingWidget";
import type { AppLocale } from "@/i18n/routing";
import { getCatalog, getPendingExpiryHours } from "@/lib/data/catalog";
import { addDays, isISODate, todayInDakar } from "@/lib/engine";
import { pageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata({ params }: PageProps<"/[locale]/reserver">): Promise<Metadata> {
  const { locale } = (await params) as { locale: AppLocale };
  const t = await getTranslations({ locale, namespace: "meta" });
  return pageMetadata({ href: "/reserver", locale, title: t("bookTitle"), description: t("bookDescription") });
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function BookPage({ params, searchParams }: PageProps<"/[locale]/reserver">) {
  const { locale } = (await params) as { locale: AppLocale };
  setRequestLocale(locale);
  const sp = await searchParams;
  const [t, catalog, expiryHours] = await Promise.all([getTranslations("booking"), getCatalog(), getPendingExpiryHours()]);

  const properties = catalog.properties.filter((p) => p.is_published);
  const propertyIds = new Set(properties.map((p) => p.id));
  const units = catalog.units.filter((u) => u.is_active && propertyIds.has(u.property_id));
  const unitIds = new Set(units.map((u) => u.id));
  const rates = catalog.rates.filter((r) => r.is_active && unitIds.has(r.unit_id));
  const today = todayInDakar();
  const from = one(sp.from);
  const to = one(sp.to);

  return (
    <div className="container-page pt-10 pb-24">
      <h1 className="text-4xl">{t("title")}</h1>
      <p className="mt-2 text-ink-700">{t("subtitle")}</p>
      <div className="mt-8">
        <BookingWidget
          locale={locale}
          today={today}
          horizon={addDays(today, 400)}
          expiryHours={expiryHours}
          properties={properties.map(({ id, slug, name, city, content }) => ({ id, slug, name, city, extras: (content[locale] ?? content.fr)?.extras }))}
          // Champs choisis un à un : `ical_token` est un secret et ne doit pas partir au navigateur.
          units={units.map(({ id, property_id, slug, name, description, bed_info, max_guests }) => ({
            id, property_id, slug, name, description, bed_info, max_guests,
          }))}
          rates={rates}
          initial={{
            property: one(sp.property),
            unit: one(sp.unit),
            from: from && isISODate(from) && from >= today ? from : undefined,
            to: to && isISODate(to) && from && to > from ? to : undefined,
          }}
        />
      </div>
    </div>
  );
}
