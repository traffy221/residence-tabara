import { ArrowRight, BedDouble, Image as ImageIcon, KeyRound, Users } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { ReactNode } from "react";
import { amenityIcon } from "@/components/site/amenity-icons";
import { Carte } from "@/components/site/Carte";
import { Frise } from "@/components/site/Frise";
import { Etape } from "@/components/site/Panorama";
import { SceneDefs, sceneFor } from "@/components/site/Scene";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getCatalog, getMedia, getPropertyBySlug, getWhatsappNumber, mediaUrl } from "@/lib/data/catalog";
import { displayRates, PERIOD_NIGHTS, todayInDakar } from "@/lib/engine";
import { capacityOf, cn, formatTime, formatXOF, t as tr, truncate, whatsappLink } from "@/lib/format";
import { propertyJsonLd } from "@/lib/seo/jsonld";
import { pageMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;

export async function generateStaticParams() {
  const { properties } = await getCatalog();
  return properties.filter((p) => p.is_published).map((p) => ({ property: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/[property]">): Promise<Metadata> {
  const { locale, property: slug } = (await params) as { locale: AppLocale; property: string };
  const data = await getPropertyBySlug(slug);
  if (!data) return {};
  const t = await getTranslations({ locale, namespace: "meta" });
  const content = data.property.content[locale] ?? data.property.content.fr ?? {};
  const media = await getMedia(data.property.id);
  const title = t("propertyTitle", { name: data.property.name, tagline: content.tagline ?? data.property.city });
  const meta = pageMetadata({
    href: { pathname: "/[property]", params: { property: slug } },
    locale,
    title,
    description: truncate(content.description ?? content.tagline ?? "", 158),
    image: media[0] ? mediaUrl(media[0].storage_path) : undefined,
  });
  return { ...meta, title: { absolute: title } };
}

export default async function PropertyPage({ params }: PageProps<"/[locale]/[property]">) {
  const { locale, property: slug } = (await params) as { locale: AppLocale; property: string };
  setRequestLocale(locale);
  const data = await getPropertyBySlug(slug);
  if (!data) notFound();
  const { property, units, rates } = data;

  const [t, th, tp, ta, tw, catalog, media, whatsapp] = await Promise.all([
    getTranslations("property"),
    getTranslations("home"),
    getTranslations("period"),
    getTranslations("amenities"),
    getTranslations("whatsapp"),
    getCatalog(),
    getMedia(property.id),
    getWhatsappNumber(),
  ]);
  const content = property.content[locale] ?? property.content.fr ?? {};
  const today = todayInDakar();
  const unitName = new Map(catalog.units.map((u) => [u.id, tr(u.name, locale)]));
  const roomsOf = (bundleId: string) =>
    catalog.combinations.filter((c) => c.bundle_id === bundleId).map((c) => unitName.get(c.room_id)).filter(Boolean);
  const others = catalog.properties.filter((p) => p.is_published && p.id !== property.id);
  /** Endroit du paysage où se trouve la maison. */
  const place = sceneFor(property.slug) === "saly" ? 1 : 0.5;
  const cover = media[0];
  const nightly = rates.filter((r) => r.period === "night").map((r) => r.amount / PERIOD_NIGHTS[r.period]);
  const priceFrom = nightly.length ? Math.min(...nightly) : null;
  const gallery = media.slice(2);
  const rooms = units.filter((u) => u.kind === "room");
  const sea = sceneFor(property.slug) === "saly";
  const facts = [
    { Icon: BedDouble, label: th("roomsCount", { count: rooms.length }) },
    { Icon: Users, label: th("capacity", { count: capacityOf(units) }) },
    ...(units.some((u) => u.kind === "bundle" && roomsOf(u.id).length >= rooms.length) ? [{ Icon: KeyRound, label: th("wholeHouse") }] : []),
  ];
  const timeText = (from: string | null, until: string | null) =>
    from && until
      ? t("timeRange", { from: formatTime(from), until: formatTime(until) })
      : from
        ? t("timeFrom", { time: formatTime(from) })
        : t("timeUntil", { time: formatTime(until) });
  const nearby = (content.nearby ?? "").split("\n").map((line) => line.split("|").map((part) => part.trim())).filter(([name]) => name);
  const mapsQuery = property.lat && property.lng ? `${property.lat},${property.lng}` : `${property.address}, ${property.postal_code ?? ""} ${property.city}, Sénégal`;
  const infos: { label: string; value: ReactNode }[] = [
    ...(property.check_in_from
      ? [{ label: t("checkIn"), value: timeText(property.check_in_from, property.check_in_until) }]
      : []),
    ...(property.check_out_until
      ? [{ label: t("checkOut"), value: timeText(property.check_out_from, property.check_out_until) }]
      : []),
    ...(content.rules ? [{ label: t("rules"), value: content.rules }] : []),
    ...(content.extras ? [{ label: t("extras"), value: content.extras }] : []),
    {
      label: t("address"),
      value: property.address || property.lat ? (
        <a
          className="underline decoration-soleil-500 decoration-2 underline-offset-4 hover:text-ink-900"
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {property.address ? `${property.address}, ${property.postal_code ?? ""} ${property.city}` : t("openMap")}
        </a>
      ) : (
        `${property.city}. ${t("toConfirm")}.`
      ),
    },
    { label: t("directions"), value: sea ? th("salyRoute") : th("thiesRoute") },
  ];
  const jsonLd = propertyJsonLd({ property, locale, units, rates, media });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <SceneDefs />
      <section>
        <Etape
          place={place}
          car={place < 1}
          photo={cover && { src: mediaUrl(cover.storage_path), alt: tr(cover.alt, locale) || property.name }}
          className="entree maison"
          title={<h1 className="nom text-creme">{property.name}</h1>}
        >
          <div className="container-page flex flex-col gap-5 pb-28 text-creme md:pb-6 lg:flex-row lg:items-end lg:justify-between lg:pb-10">
            {content.tagline && <p className="max-w-xl text-xl lg:text-2xl">{content.tagline}</p>}
            <div className="hidden flex-wrap items-end justify-between gap-x-8 gap-y-4 md:flex">
              {priceFrom != null && (
                <p>
                  <span className="block text-sm text-creme/85">{t("priceFrom")}</span>
                  <span className="text-2xl font-medium text-soleil-500 lg:text-3xl">{formatXOF(priceFrom, locale)}</span> <span className="text-creme/85">{tp("night")}</span>
                </p>
              )}
              <div className="flex gap-3">
                {whatsapp && (
                  <a
                    href={whatsappLink(whatsapp, tw("propertyMessage", { name: property.name, city: property.city }))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-whatsapp"
                  >
                    <WhatsAppIcon className="size-4" /> WhatsApp
                  </a>
                )}
                <Link href={{ pathname: "/reserver", query: { property: property.slug } }} className="btn-sun">
                  {t("book")} <ArrowRight className="size-4" aria-hidden />
                </Link>
              </div>
            </div>
          </div>
        </Etape>
      </section>
      <Frise />

      {/* Présentation */}
      <section aria-labelledby="about-title" className="grid lg:min-h-[680px] lg:grid-cols-2">
        <div className="flex flex-col justify-center px-4 py-16 sm:px-8 lg:py-24 lg:pr-16 lg:pl-[max(2rem,calc((100vw-80rem)/2+2rem))]">
          <h2 id="about-title" className="text-5xl leading-none lg:text-7xl">{t("about")}</h2>
          {content.description && <p className="mt-8 text-xl leading-relaxed whitespace-pre-line text-ink-700">{content.description}</p>}
          <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-lg">
            {facts.map(({ Icon, label }) => (
              <li key={label} className="flex items-center gap-3"><Icon className="size-6 shrink-0 text-terre-500" strokeWidth={1.5} aria-hidden /> {label}</li>
            ))}
          </ul>
        </div>
        <div className="relative min-h-[320px] bg-lin-200 sm:min-h-[440px]">
          {media[1] ? (
            <Image src={mediaUrl(media[1].storage_path)} alt={tr(media[1].alt, locale) || property.name} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-ink-700">
              <ImageIcon className="size-10" strokeWidth={1.25} aria-hidden />
              <p>{th("photoSoon")}</p>
            </div>
          )}
        </div>
      </section>

      {gallery.length > 0 && (
        <section aria-label={t("gallery")}>
          <ul className="grid grid-cols-2 gap-1 pt-1 md:grid-cols-3">
            {gallery.map((m, i) => {
              // La première est en grand (4 cases sur ordinateur). La dernière s'élargit pour ne pas laisser de case vide.
              const big = i === 0 && gallery.length > 2;
              const last = i === gallery.length - 1 && gallery.length > 2;
              const rest = gallery.length % 3;
              return (
              <li
                key={m.id}
                className={cn(
                  "relative aspect-[4/3]",
                  big && "col-span-2 md:row-span-2",
                  last && gallery.length % 2 === 0 && "max-md:col-span-2 max-md:aspect-[8/3]",
                  last && rest === 1 && "md:col-span-3 md:aspect-[4/1]",
                  last && rest === 2 && "md:col-span-2 md:aspect-auto",
                )}
              >
                <Image src={mediaUrl(m.storage_path)} alt={tr(m.alt, locale) || property.name} fill sizes={big || last ? "(min-width: 768px) 67vw, 100vw" : "(min-width: 768px) 33vw, 50vw"} className="object-cover" />
              </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Chambres, formules et tarifs */}
      <section aria-labelledby="units-title" className={cn("text-creme", sea ? "bg-terre-500" : "bg-marine-500")}>
        <div className="container-page grid gap-10 py-20 lg:grid-cols-[1fr_1.7fr] lg:gap-16 lg:py-28">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <h2 id="units-title" className="text-5xl leading-none text-creme lg:text-7xl">{t("units")}</h2>
            <p className="mt-6 text-lg text-creme">{t("ratesNote")}</p>
            {content.extras && <p className="mt-3 text-lg text-creme">{t("extras")}{locale === "fr" ? "\u00a0" : ""}: {content.extras}</p>}
          </div>
          <ul className="divide-y divide-creme/25 border-y border-creme/25">
            {units.map((u) => {
              const rooms = u.kind === "bundle" ? roomsOf(u.id) : [];
              return (
                <li key={u.id} className="grid gap-x-8 gap-y-5 py-8 sm:grid-cols-[1fr_auto] sm:items-end">
                  <div>
                    <h3 className="text-3xl text-creme lg:text-4xl">{tr(u.name, locale)}</h3>
                    <div className="mt-3 space-y-1.5 text-creme">
                      <p className="flex items-center gap-3"><Users className="size-5 shrink-0" strokeWidth={1.5} aria-hidden /> {t("maxGuests", { count: u.max_guests })}</p>
                      {tr(u.bed_info, locale) && <p className="flex items-center gap-3"><BedDouble className="size-5 shrink-0" strokeWidth={1.5} aria-hidden /> {tr(u.bed_info, locale)}</p>}
                      {rooms.length > 0 && <p>{t("composedOf", { rooms: rooms.join(", ") })}</p>}
                      {tr(u.description, locale) && <p>{tr(u.description, locale)}</p>}
                    </div>
                  </div>
                  <div className="flex items-end justify-between gap-6 sm:flex-col sm:items-end sm:gap-4">
                    <ul className="space-y-1 sm:text-right">
                      {displayRates(u.id, rates, today).map((r) => (
                        <li key={r.id}>
                          <span className="text-xl font-medium whitespace-nowrap">{formatXOF(r.amount, locale)}</span>{" "}
                          <span className="text-creme">
                            {tp(r.period)}
                            {r.min_nights > 1 && r.period === "night" && `, ${t("minNights", { count: r.min_nights })}`}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <Link
                      href={{ pathname: "/reserver", query: { property: property.slug, unit: u.slug } }}
                      className="btn-sun shrink-0"
                      aria-label={`${t("book")} : ${tr(u.name, locale)}`}
                    >
                      {t("book")}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Équipements */}
      {property.amenities.length > 0 && (
        <section aria-labelledby="amenities-title">
          <div className="container-page grid gap-10 py-20 lg:grid-cols-[1fr_1.7fr] lg:gap-16 lg:py-28">
            <h2 id="amenities-title" className="text-5xl leading-none lg:text-7xl">{t("amenities")}</h2>
            <ul className="grid gap-x-10 sm:grid-cols-2">
              {property.amenities.map((a) => {
                const Icon = amenityIcon(a);
                return (
                  <li key={a} className="flex items-center gap-4 border-b border-ink-900/15 py-5 text-lg">
                    <Icon className="size-7 shrink-0 text-terre-500" strokeWidth={1.5} aria-hidden />
                    {ta.has(a) ? ta(a) : a}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      {/* À proximité */}
      {nearby.length > 0 && (
        <section aria-labelledby="nearby-title" className="bg-nuit-900 text-creme">
          <div className="container-page grid gap-10 py-20 lg:grid-cols-[1fr_1.7fr] lg:gap-16 lg:py-28">
            <h2 id="nearby-title" className="text-5xl leading-none text-creme lg:text-7xl">{t("nearby")}</h2>
            <ul className="grid gap-x-10 sm:grid-cols-2">
              {nearby.map(([name, duration]) => (
                <li key={name} className="flex items-baseline justify-between gap-4 border-b border-creme/25 py-5 text-lg">
                  {name} {duration && <span className="shrink-0 text-soleil-500">{duration}</span>}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Infos pratiques et carte */}
      <section aria-labelledby="practical-title" className="grid bg-lin-100 lg:min-h-[680px] lg:grid-cols-2">
        <div className="relative aspect-[775/704] overflow-hidden lg:aspect-auto">
          <Carte label={th("mapLabel")} airport={th("airport")} ocean={th("ocean")} focus={sceneFor(property.slug)} className="absolute inset-0 size-full" />
        </div>
        <div className="flex flex-col justify-center px-4 py-16 sm:px-8 lg:py-20 lg:pr-[max(2rem,calc((100vw-80rem)/2+2rem))] lg:pl-16">
          <h2 id="practical-title" className="text-5xl leading-none lg:text-7xl">{t("practical")}</h2>
          <dl className="mt-10 divide-y divide-ink-900/15 border-y border-ink-900/15 text-lg">
            {infos.map(({ label, value }) => (
              <div key={label} className="grid gap-1 py-5 sm:grid-cols-[9rem_1fr] sm:gap-6">
                <dt className="font-medium">{label}</dt>
                <dd className="text-ink-700">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-10">
            <Link href={{ pathname: "/reserver", query: { property: property.slug } }} className="btn-primary px-8 py-4 text-base">{t("availabilityCta")} <ArrowRight className="size-4" aria-hidden /></Link>
          </div>
        </div>
      </section>

      {others.map((o) => (
        <section key={o.id} className={cn(sceneFor(o.slug) === "saly" ? "bg-terre-500 text-creme" : "bg-linear-to-b from-[#ff8f45] to-[#ffcf6b] text-nuit-900")}>
          <div className="container-page py-16 lg:py-24">
            <p className="text-lg">{t("otherProperty")}</p>
            <div className="mt-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-8">
              <h2 className="text-[clamp(5rem,20vw,15rem)] leading-[0.85] tracking-[-0.045em] text-current">{o.city}</h2>
              <Link href={{ pathname: "/[property]", params: { property: o.slug } }} className="btn-sun">
                {th("seeHouse")} <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        </section>
      ))}

      {/* Mobile : prix et réservation toujours à portée de pouce */}
      <div className="sticky bottom-0 z-30 flex items-center justify-between gap-4 border-t border-ink-900/10 bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
        {priceFrom != null ? (
          <p className="text-sm leading-tight text-ink-700">
            {t("priceFrom")} <span className="block text-base font-medium text-ink-900">{formatXOF(priceFrom, locale)} {tp("night")}</span>
          </p>
        ) : <span />}
        <Link href={{ pathname: "/reserver", query: { property: property.slug } }} className="btn-primary">{t("book")}</Link>
      </div>
    </>
  );
}
