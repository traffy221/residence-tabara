import { getTranslations } from "next-intl/server";
import { getWhatsappNumber } from "@/lib/data/catalog";
import { whatsappLink } from "@/lib/format";
import { WhatsAppIcon } from "./WhatsAppIcon";

export async function WhatsAppFloating() {
  const t = await getTranslations("whatsapp");
  const number = await getWhatsappNumber();
  if (!number) return null;
  return (
    <a
      href={whatsappLink(number, t("defaultMessage"))}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t("label")}
      title={t("label")}
      className="fixed right-5 bottom-24 md:bottom-5 z-50 flex size-14 items-center justify-center rounded-full bg-atlantic-700 text-white shadow-lg shadow-black/20 transition-transform hover:scale-105"
    >
      <WhatsAppIcon className="size-7" />
    </a>
  );
}
