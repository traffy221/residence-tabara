import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import { getPublishedProperties } from "@/lib/data/catalog";
import { Frise } from "./Frise";
import { HeaderShell } from "./HeaderShell";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { NavLink } from "./NavLink";

export async function Header({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "nav" });
  const properties = await getPublishedProperties();
  const language = (
    <Suspense fallback={null}>
      <LanguageSwitcher label={t("language")} />
    </Suspense>
  );

  return (
    <HeaderShell>
      <div className="container-page flex h-20 items-center justify-between gap-4 lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <Link href="/" className="lg:justify-self-start">
          <Logo className="logo-fonce h-11 lg:h-13" />
          <Logo inverse className="logo-clair h-11 lg:h-13" />
        </Link>

        <nav className="hidden items-center gap-9 text-[17px] font-medium lg:flex" aria-label={t("main")}>
          {properties.map((p) => (
            <NavLink key={p.id} href={{ pathname: "/[property]", params: { property: p.slug } }}>{p.city}</NavLink>
          ))}
          <NavLink href="/contact">{t("contact")}</NavLink>
        </nav>

        <div className="flex items-center justify-end gap-2 lg:gap-6">
          <div className="hidden lg:block">{language}</div>
          <Link href="/reserver" className="btn-sun hidden px-7 py-3 text-base sm:inline-flex">{t("book")}</Link>
          <MobileMenu label={t("menu")} closeLabel={t("close")}>
            <nav className="flex flex-1 flex-col px-4 pt-4 sm:px-8" aria-label={t("menu")}>
              {properties.map((p) => (
                <NavLink key={p.id} href={{ pathname: "/[property]", params: { property: p.slug } }} className="border-b border-creme/20 py-5">
                  <span className="block font-display text-6xl leading-none">{p.city}</span>
                  <span className="mt-2 block text-creme/80">{p.name}</span>
                </NavLink>
              ))}
              <NavLink href="/contact" className="py-6 font-display text-3xl">{t("contact")}</NavLink>
              <div className="mt-auto flex items-center justify-between gap-6 pt-6 pb-8">
                {language}
                <Link href="/reserver" className="btn-sun flex-1 py-4 text-base">{t("book")}</Link>
              </div>
            </nav>
            <Frise />
          </MobileMenu>
        </div>
      </div>
    </HeaderShell>
  );
}
