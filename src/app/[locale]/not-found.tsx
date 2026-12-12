import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <div className="container-page py-24 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-3 text-4xl">{t("title")}</h1>
      <Link href="/" className="btn-primary mt-8">{t("back")}</Link>
    </div>
  );
}
