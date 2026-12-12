import type { Metadata } from "next";
import { getPathname } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { env } from "@/lib/env";

type Href = Parameters<typeof getPathname>[0]["href"];

export function absoluteUrl(path: string): string {
  return `${env.siteUrl}${path === "/" ? "" : path}` || env.siteUrl;
}

/** URL canonique + hreflang (fr, en, x-default) pour une route localisée. */
export function localizedAlternates(href: Href, locale: AppLocale): Metadata["alternates"] {
  const languages: Record<string, string> = {};
  for (const l of routing.locales) languages[l] = absoluteUrl(getPathname({ href, locale: l }));
  languages["x-default"] = languages[routing.defaultLocale];
  return { canonical: languages[locale], languages };
}

export function pageMetadata(opts: {
  href: Href;
  locale: AppLocale;
  title: string;
  description: string;
  image?: string;
  noindex?: boolean;
}): Metadata {
  const alternates = localizedAlternates(opts.href, opts.locale);
  return {
    title: opts.title,
    description: opts.description,
    alternates,
    robots: opts.noindex ? { index: false, follow: false } : undefined,
    openGraph: {
      type: "website",
      siteName: "Résidence Tabara",
      title: opts.title,
      description: opts.description,
      url: alternates?.canonical as string,
      locale: opts.locale === "fr" ? "fr_SN" : "en_US",
      alternateLocale: opts.locale === "fr" ? ["en_US"] : ["fr_SN"],
      // Sans photo : image au logo (app/[locale]/opengraph-image.tsx), à citer ici car ce bloc remplace celui du layout.
      images: opts.image
        ? [{ url: opts.image }]
        : [{ url: absoluteUrl(`${opts.locale === routing.defaultLocale ? "" : `/${opts.locale}`}/opengraph-image`), width: 1200, height: 630, alt: "Résidence Tabara" }],
    },
    twitter: { card: "summary_large_image", title: opts.title, description: opts.description },
  };
}
