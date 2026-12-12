import { ArrowRight, BedDouble, Image as ImageIcon, KeyRound, Plane, Plus, Users } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { amenityIcon } from "@/components/site/amenity-icons";
import { Carte } from "@/components/site/Carte";
import { Frise } from "@/components/site/Frise";
import { Etape } from "@/components/site/Panorama";
import { SceneDefs, sceneFor } from "@/components/site/Scene";
import { SearchBar } from "@/components/site/SearchBar";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getCatalog, getMedia, getPendingExpiryHours, mediaUrl } from "@/lib/data/catalog";
import { displayRates, PERIOD_NIGHTS, todayInDakar } from "@/lib/engine";
import { capacityOf, cn, formatTime, formatXOF, t as tr } from "@/lib/format";
import { absoluteUrl, pageMetadata } from "@/lib/seo/metadata";
import { getPathname } from "@/i18n/navigation";

export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = (await params) as { locale: AppLocale };
  const t = await getTranslations({ locale, namespace: "meta" });
  return { ...pageMetadata({ href: "/", locale, title: t("homeTitle"), description: t("homeDescription") }), title: { absolute: t("homeTitle") } };
}

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const tp = await getTranslations("period");
  const ta = await getTranslations("amenities");
  const [catalog, media, hours] = await Promise.all([getCatalog(), getMedia(), getPendingExpiryHours()]);
  const properties = catalog.properties.filter((p) => p.is_published);

  const fromPrice = (propertyId: string) => {
    const unitIds = new Set(catalog.units.filter((u) => u.property_id === propertyId && u.is_active).map((u) => u.id));
    const nightly = catalog.rates
      .filter((r) => r.is_active && unitIds.has(r.unit_id) && r.period === "night")
      .map((r) => r.amount / PERIOD_NIGHTS[r.period]);
    return nightly.length ? Math.min(...nightly) : null;
  };

  const roomsOf = (propertyId: string) => catalog.units.filter((u) => u.property_id === propertyId && u.kind === "room" && u.is_active);
  const combinedRooms = (unitId: string) => catalog.combinations.filter((c) => c.bundle_id === unitId).length;
  /** Une formule active couvre-t-elle toutes les chambres ? */
  const hasWholeHouse = (propertyId: string) =>
    catalog.units.some((u) => u.property_id === propertyId && u.kind === "bundle" && u.is_active && combinedRooms(u.id) >= roomsOf(propertyId).length);

  /** Formules tirées de la table `rates` : une chambre (prix le plus bas par maison), plusieurs chambres, maison entière. */
  type Offer = { key: string; label: string; property: string; unit?: string; price: number; period: "night" | "week" | "month"; from: boolean };
  const today = todayInDakar();
  const roomOffers: Offer[] = [];
  const groupOffers: Offer[] = [];
  const wholeOffers: Offer[] = [];
  for (const p of properties) {
    const roomRates = roomsOf(p.id).flatMap((u) => displayRates(u.id, catalog.rates, today)).filter((r) => r.period === "night");
    if (roomRates.length) {
      const price = Math.min(...roomRates.map((r) => r.amount));
      roomOffers.push({ key: p.id, label: t("roomIn", { city: p.city }), property: p.slug, price, period: "night", from: roomRates.some((r) => r.amount !== price) });
    }
    for (const u of catalog.units.filter((u) => u.property_id === p.id && u.kind === "bundle" && u.is_active)) {
      const rates = displayRates(u.id, catalog.rates, today);
      const whole = combinedRooms(u.id) >= roomsOf(p.id).length && rates.some((r) => r.period !== "night");
      for (const r of rates) {
        (whole ? wholeOffers : groupOffers).push({ key: r.id, label: `${tr(u.name, locale)}, ${p.city}`, property: p.slug, unit: u.slug, price: r.amount, period: r.period, from: false });
      }
    }
  }
  const options = [
    { title: t("optionRoom"), text: t("optionRoomText"), offers: roomOffers },
    { title: t("optionGroup"), text: t("optionGroupText"), offers: groupOffers },
    { title: t("optionWhole"), text: t("optionWholeText"), offers: wholeOffers },
  ].filter((o) => o.offers.length > 0);

  const steps = [
    { title: t("step1Title"), text: t("step1Text") },
    { title: t("step2Title"), text: t("step2Text", { hours }) },
    { title: t("step3Title"), text: t("step3Text") },
  ];
  const withTimes = properties.filter((p) => p.check_in_from && p.check_out_until);
  const faq = [
    { q: t("faq1Q"), a: t("faq1A") },
    { q: t("faq2Q"), a: t("faq2A") },
    { q: t("faq3Q"), a: t("faq3A") },
    { q: t("faq4Q"), a: t("faq4A", { hours }) },
    ...(withTimes.length
      ? [{
          q: t("faqTimesQ"),
          a: withTimes.map((p) => t(p.check_in_until ? "faqTimesA" : "faqTimesFromA", { city: p.city, from: formatTime(p.check_in_from), until: formatTime(p.check_in_until), out: formatTime(p.check_out_until) })).join(" "),
        }]
      : []),
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${absoluteUrl("/")}#website`, name: "Résidence Tabara", url: absoluteUrl(getPathname({ href: "/", locale })), inLanguage: locale },
      ...properties.map((p) => ({
        "@type": "LodgingBusiness",
        "@id": `${absoluteUrl("/")}#${p.slug}`,
        name: p.name,
        url: absoluteUrl(getPathname({ href: { pathname: "/[property]", params: { property: p.slug } }, locale })),
        address: { "@type": "PostalAddress", addressLocality: p.city, addressCountry: p.country_code },
      })),
    ],
  };

  const search = (
    <SearchBar
      action={getPathname({ href: "/reserver", locale: locale as AppLocale })}
      today={today}
      properties={properties.map((p) => ({ slug: p.slug, label: `${p.city}, ${p.name}` }))}
      labels={{ where: t("searchWhere"), from: t("searchFrom"), to: t("searchTo"), submit: t("searchSubmit") }}
    />
  );

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <SceneDefs />

      <section>
        <Etape
          place={0.84}
          car
          className="entree accueil"
          title={
            <div className="container-page pt-28 lg:pt-[14cqh]">
              <h1 className="max-w-[11ch] text-[min(16cqw,19cqh)] leading-[0.92] tracking-[-0.04em] text-creme lg:max-w-none">{t("heroTitle")}</h1>
            </div>
          }
        >
          <div className="container-page pb-6 text-creme lg:pb-9">
            <p className="mb-5 text-lg text-balance lg:mb-6 lg:text-xl">{t("heroSubtitle")}</p>
            <div className="hidden lg:block">{search}</div>
            <Link href="/reserver" className="btn-sun w-full py-4 text-base lg:hidden">{t("searchSubmit")}</Link>
          </div>
        </Etape>
      </section>
      <Frise />

      <section className="container-page py-20 lg:py-28">
        <p className="max-w-5xl font-display text-4xl leading-[1.15] text-marine-500 text-balance lg:text-6xl">{t("terangaText")}</p>
      </section>

      {/* Une bande en deux moitiés par maison : photo et informations, en alternance */}
      {properties.map((p, i) => {
        const photo = media.find((m) => m.property_id === p.id);
        const price = fromPrice(p.id);
        const content = p.content[locale as AppLocale] ?? p.content.fr;
        const flip = i % 2 === 1;
        const rooms = roomsOf(p.id);
        const facts = [
          { Icon: BedDouble, label: t("roomsCount", { count: rooms.length }) },
          { Icon: Users, label: t("capacity", { count: capacityOf(catalog.units.filter((u) => u.property_id === p.id && u.is_active)) }) },
          ...(hasWholeHouse(p.id) ? [{ Icon: KeyRound, label: t("wholeHouse") }] : []),
          ...p.amenities.slice(0, 6).map((a) => ({ Icon: amenityIcon(a), label: ta.has(a) ? ta(a) : a })),
        ];
        return (
          <section key={p.id} aria-labelledby={`maison-${p.slug}`} className={cn("grid text-creme lg:grid-cols-2", flip ? "bg-terre-500" : "bg-marine-500")}>
            <div className={cn("relative min-h-[280px] bg-lin-200 sm:min-h-[400px] lg:min-h-[640px]", flip && "lg:order-2")}>
              {photo ? (
                <Image src={mediaUrl(photo.storage_path)} alt={`${p.name}, ${p.city}`} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-ink-700">
                  <ImageIcon className="size-10" strokeWidth={1.25} aria-hidden />
                  <p>{t("photoSoon")}</p>
                </div>
              )}
            </div>
            <div
              className={cn(
                "flex flex-col justify-center px-4 py-14 sm:px-8 lg:py-20",
                flip ? "lg:pr-16 lg:pl-[max(2rem,calc((100vw-80rem)/2+2rem))]" : "lg:pl-16 lg:pr-[max(2rem,calc((100vw-80rem)/2+2rem))]",
              )}
            >
              <h2 id={`maison-${p.slug}`} className="text-6xl leading-none text-creme lg:text-8xl">{p.city}</h2>
              <p className="mt-4 text-xl">{p.name}</p>
              {content?.description && <p className="mt-6 max-w-xl text-lg">{content.description}</p>}
              <ul className="mt-8 grid max-w-xl gap-x-6 gap-y-3 sm:grid-cols-2">
                {facts.map(({ Icon, label }) => (
                  <li key={label} className="flex items-center gap-3"><Icon className="size-5 shrink-0 text-soleil-400" strokeWidth={1.5} aria-hidden /> {label}</li>
                ))}
              </ul>
              <div className="mt-9 flex flex-wrap items-end gap-x-9 gap-y-5">
                {price != null && (
                  <p>
                    <span className="block text-sm">{t("from")}</span>
                    <span className="font-display text-4xl whitespace-nowrap">{formatXOF(price, locale)}</span> <span>{tp("night")}</span>
                  </p>
                )}
                <Link href={{ pathname: "/[property]", params: { property: p.slug } }} className="btn-sun">
                  {t("seeHouse")} <ArrowRight className="size-4" aria-hidden />
                </Link>
              </div>
            </div>
          </section>
        );
      })}

      {/* Formules et prix */}
      <section aria-labelledby="options-title">
        <div className="container-page py-20 lg:py-28">
          <h2 id="options-title" className="max-w-4xl text-5xl leading-none lg:text-7xl">{t("optionsTitle")}</h2>
          <div className="mt-12 grid gap-12 lg:mt-16 lg:grid-cols-3 lg:gap-10">
            {options.map(({ title, text, offers }) => (
              <div key={title} className="flex flex-col border-t-2 border-marine-500 pt-6">
                <h3 className="text-3xl lg:text-4xl">{title}</h3>
                <p className="mt-2 text-lg text-ink-700 lg:min-h-14">{text}</p>
                <ul className="mt-6 divide-y divide-ink-900/15 border-y border-ink-900/15">
                  {offers.map((o) => (
                    <li key={o.key}>
                      <Link href={{ pathname: "/reserver", query: { property: o.property, ...(o.unit && { unit: o.unit }) } }} className="group flex items-center justify-between gap-4 py-4">
                        <span>
                          <span className="block text-ink-700 group-hover:underline">{o.label}</span>
                          <span className="text-xl font-medium">{o.from && `${t("fromLower")} `}{formatXOF(o.price, locale)}</span>{" "}
                          <span className="text-ink-700">{tp(o.period)}</span>
                        </span>
                        <ArrowRight className="size-5 shrink-0 text-terre-500" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-8 text-ink-700">{t("optionsNote")}</p>
        </div>
      </section>

      {/* Où sont les maisons */}
      <section aria-labelledby="place-title" className="grid bg-lin-100 lg:min-h-[680px] lg:grid-cols-2">
        <div className="relative aspect-[775/704] overflow-hidden lg:aspect-auto">
          <Carte label={t("mapLabel")} airport={t("airport")} ocean={t("ocean")} className="absolute inset-0 size-full" />
        </div>
        <div className="flex flex-col justify-center px-4 py-16 sm:px-8 lg:py-20 lg:pr-[max(2rem,calc((100vw-80rem)/2+2rem))] lg:pl-16">
          <h2 id="place-title" className="text-5xl leading-none lg:text-7xl">{t("placeTitle")}</h2>
          <div className="mt-10 divide-y divide-ink-900/15 border-y border-ink-900/15">
            {properties.map((p) => {
              const sea = sceneFor(p.slug) === "saly";
              return (
                <div key={p.id} className="py-7">
                  <h3 className="text-3xl lg:text-4xl">
                    <Link href={{ pathname: "/[property]", params: { property: p.slug } }} className="underline decoration-soleil-500 decoration-2 underline-offset-8 hover:decoration-marine-500">{p.city}</Link>
                  </h3>
                  <p className="mt-4 text-lg text-ink-700">{sea ? t("salyText") : t("thiesText")}</p>
                  <p className="mt-3 flex items-center gap-3"><Plane className="size-5 shrink-0 text-terre-500" strokeWidth={1.5} aria-hidden /> {sea ? t("salyRoute") : t("thiesRoute")}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Comment réserver */}
      <section aria-labelledby="steps-title" className="bg-nuit-900 text-creme">
        <div className="container-page py-20 lg:py-28">
          <h2 id="steps-title" className="max-w-4xl text-5xl leading-none text-creme lg:text-7xl">{t("stepsTitle")}</h2>
          <ol className="mt-12 grid gap-10 lg:mt-16 lg:grid-cols-3">
            {steps.map(({ title, text }, i) => (
              <li key={title} className="grid grid-cols-[4rem_1fr] lg:block">
                <span aria-hidden className="font-display text-6xl leading-none text-soleil-500 lg:text-8xl">{i + 1}</span>
                <div>
                  <h3 className="text-2xl text-creme lg:mt-6 lg:text-3xl">{title}</h3>
                  <p className="mt-2 max-w-sm text-lg text-creme/85">{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <Link href="/reserver" className="btn-sun mt-12 px-8 py-4 text-base">{t("searchSubmit")} <ArrowRight className="size-4" aria-hidden /></Link>
        </div>
        <Frise />
      </section>

      {/* Questions fréquentes */}
      <section aria-labelledby="faq-title">
        <div className="container-page grid gap-10 py-20 lg:grid-cols-[1fr_1.6fr] lg:py-28">
          <div>
            <h2 id="faq-title" className="text-5xl leading-none lg:text-7xl">{t("faqTitle")}</h2>
            <p className="mt-6 text-lg text-ink-700">
              {t("faqMore")}{" "}
              <Link href="/contact" className="font-medium text-marine-500 underline decoration-soleil-500 decoration-2 underline-offset-4">{t("faqContact")}</Link>
            </p>
          </div>
          <div className="divide-y divide-ink-900/20 border-y border-ink-900/20">
            {faq.map(({ q, a }) => (
              <details key={q} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-6 text-xl [&::-webkit-details-marker]:hidden">
                  {q}
                  <Plus className="size-6 shrink-0 text-braise-500 transition-transform group-open:rotate-45 motion-reduce:transition-none" aria-hidden />
                </summary>
                <p className="max-w-2xl pb-6 text-lg text-ink-700">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-linear-to-b from-[#e6a673] to-[#f6d9a8]">
        <div className="container-page py-20 lg:py-28">
          <h2 className="text-[clamp(3.2rem,11vw,9.5rem)] leading-[0.9] tracking-[-0.04em] text-nuit-900">{t("closingTitle")}</h2>
          <div className="mt-10 lg:mt-14">{search}</div>
        </div>
      </section>
    </>
  );
}
