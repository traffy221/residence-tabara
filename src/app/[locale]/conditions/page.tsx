import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LegalPageView } from "@/components/site/LegalPageView";
import type { AppLocale } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata({ params }: PageProps<"/[locale]/conditions">): Promise<Metadata> {
  const { locale } = (await params) as { locale: AppLocale };
  const t = await getTranslations({ locale, namespace: "legal" });
  return pageMetadata({ href: "/conditions", locale, title: t("termsTitle"), description: t("termsTitle") });
}

export default async function Page({ params }: PageProps<"/[locale]/conditions">) {
  const { locale } = (await params) as { locale: AppLocale };
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "legal" });
  return <LegalPageView page="terms" locale={locale} title={t("termsTitle")} />;
}
