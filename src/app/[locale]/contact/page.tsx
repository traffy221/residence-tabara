import { Mail, MapPin } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getPublishedProperties, getWhatsappNumber } from "@/lib/data/catalog";
import { env } from "@/lib/env";
import { whatsappLink } from "@/lib/format";
import { pageMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/[locale]/contact">): Promise<Metadata> {
  const { locale } = (await params) as { locale: AppLocale };
  const t = await getTranslations({ locale, namespace: "meta" });
  return pageMetadata({ href: "/contact", locale, title: t("contactTitle"), description: t("contactDescription") });
}

export default async function ContactPage({ params }: PageProps<"/[locale]/contact">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tw, properties, whatsapp] = await Promise.all([
    getTranslations("contact"),
    getTranslations("whatsapp"),
    getPublishedProperties(),
    getWhatsappNumber(),
  ]);
  const email = properties.find((p) => p.email)?.email ?? env.adminEmail;

  return (
    <div className="container-page max-w-3xl pt-12 pb-24">
      <h1 className="text-4xl">{t("title")}</h1>
      <p className="mt-4 text-lg text-ink-700">{t("intro")}</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {whatsapp && (
          <a href={whatsappLink(whatsapp, tw("defaultMessage"))} target="_blank" rel="noopener noreferrer" className="card flex items-center gap-4 p-5 hover:shadow-md">
            <span className="flex size-11 items-center justify-center rounded-full bg-[#25D366] text-white">
              <WhatsAppIcon className="size-5" />
            </span>
            <span>
              <span className="block font-medium">{t("whatsapp")}</span>
              <span className="text-sm text-ink-700">+{whatsapp}</span>
            </span>
          </a>
        )}
        {email && (
          <a href={`mailto:${email}`} className="card flex items-center gap-4 p-5 hover:shadow-md">
            <span className="flex size-11 items-center justify-center rounded-full bg-marine-500 text-white">
              <Mail className="size-5" aria-hidden />
            </span>
            <span>
              <span className="block font-medium">{t("email")}</span>
              <span className="text-sm text-ink-700">{email}</span>
            </span>
          </a>
        )}
      </div>

      <h2 className="mt-12 text-2xl">{t("addresses")}</h2>
      <ul className="mt-4 space-y-3">
        {properties.map((p) => (
          <li key={p.id} className="flex gap-3">
            <MapPin className="mt-1 size-5 shrink-0 text-marine-500" aria-hidden />
            <div>
              <Link href={{ pathname: "/[property]", params: { property: p.slug } }} className="font-medium hover:text-marine-600">
                {p.name}
              </Link>
              <p className="text-ink-700">{[p.address, [p.postal_code, p.city].filter(Boolean).join(" ")].filter(Boolean).join(", ")}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
