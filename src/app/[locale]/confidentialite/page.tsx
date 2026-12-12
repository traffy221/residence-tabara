import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LegalPageView } from "@/components/site/LegalPageView";
import type { AppLocale } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata({ params }: PageProps<"/[locale]/confidentialite">): Promise<Metadata> {
  const { locale } = (await params) as { locale: AppLocale };
  const t = await getTranslations({ locale, namespace: "legal" });
  return pageMetadata({ href: "/confidentialite", locale, title: t("privacyTitle"), description: t("privacyTitle") });
}

export default async function Page({ params }: PageProps<"/[locale]/confidentialite">) {
  const { locale } = (await params) as { locale: AppLocale };
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "legal" });
  return <LegalPageView page="privacy" locale={locale} title={t("privacyTitle")} />;
}
