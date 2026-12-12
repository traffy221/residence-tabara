import type { MetadataRoute } from "next";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getPublishedProperties } from "@/lib/data/catalog";
import { absoluteUrl } from "@/lib/seo/metadata";

export const revalidate = 3600;

type Href = Parameters<typeof getPathname>[0]["href"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const properties = await getPublishedProperties();
  const entries: { href: Href; priority: number; changeFrequency: "weekly" | "monthly" | "yearly" }[] = [
    { href: "/", priority: 1, changeFrequency: "weekly" },
    ...properties.map((p) => ({
      href: { pathname: "/[property]" as const, params: { property: p.slug } },
      priority: 0.9,
      changeFrequency: "weekly" as const,
    })),
    { href: "/reserver", priority: 0.8, changeFrequency: "weekly" },
    { href: "/contact", priority: 0.5, changeFrequency: "monthly" },
    { href: "/conditions", priority: 0.2, changeFrequency: "yearly" },
    { href: "/mentions-legales", priority: 0.1, changeFrequency: "yearly" },
    { href: "/confidentialite", priority: 0.1, changeFrequency: "yearly" },
  ];

  return entries.flatMap(({ href, priority, changeFrequency }) => {
    const languages = Object.fromEntries(routing.locales.map((l) => [l, absoluteUrl(getPathname({ href, locale: l }))]));
    return routing.locales.map((locale) => ({
      url: languages[locale],
      changeFrequency,
      priority,
      alternates: { languages: { ...languages, "x-default": languages[routing.defaultLocale] } },
    }));
  });
}
