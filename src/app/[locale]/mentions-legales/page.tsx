import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LegalPageView } from "@/components/site/LegalPageView";
import type { AppLocale } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata({ params }: PageProps<"/[locale]/mentions-legales">): Promise<Metadata> {
  const { locale } = (await params) as { locale: AppLocale };
  const t = await getTranslations({ locale, namespace: "legal" });
  return pageMetadata({ href: "/mentions-legales", locale, title: t("legalTitle"), description: t("legalTitle") });
}

export default async function Page({ params }: PageProps<"/[locale]/mentions-legales">) {
  const { locale } = (await params) as { locale: AppLocale };
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "legal" });
  return <LegalPageView page="legal" locale={locale} title={t("legalTitle")} />;
}
