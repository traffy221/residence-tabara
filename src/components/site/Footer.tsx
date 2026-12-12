import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getPublishedProperties } from "@/lib/data/catalog";
import { Logo } from "./Logo";

export async function Footer({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "footer" });
  const properties = await getPublishedProperties();
  const link = "inline-block py-1.5 underline-offset-4 hover:underline";
  const year = new Date().getFullYear();

  return (
    <footer className="bg-nuit-900 text-creme">
      <div className="container-page grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr] lg:py-20">
        <div className="sm:col-span-2 lg:col-span-1">
          <Logo kind="complet" inverse className="h-44 lg:h-52" />
          <p className="mt-8 text-lg text-creme/85">{t("tagline")}</p>
          <Link href="/reserver" className="btn-sun mt-8">{t("book")}</Link>
        </div>
        <nav aria-labelledby="pied-maisons">
          <p id="pied-maisons" className="text-creme/75">{t("houses")}</p>
          <ul className="mt-3">
            {properties.map((p) => (
              <li key={p.id}>
                <Link href={{ pathname: "/[property]", params: { property: p.slug } }} className={link}>{p.name}, {p.city}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-labelledby="pied-infos">
          <p id="pied-infos" className="text-creme/75">{t("info")}</p>
          <ul className="mt-3">
            <li><Link href="/contact" className={link}>{t("contact")}</Link></li>
            <li><Link href="/conditions" className={link}>{t("terms")}</Link></li>
            <li><Link href="/mentions-legales" className={link}>{t("legal")}</Link></li>
            <li><Link href="/confidentialite" className={link}>{t("privacy")}</Link></li>
          </ul>
        </nav>
      </div>
      <p className="container-page border-t border-creme/15 py-6 text-sm text-creme/75">
        © {year} Résidence Tabara. {t("rights")}
      </p>
    </footer>
  );
}
