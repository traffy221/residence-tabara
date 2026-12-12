import { getTranslations } from "next-intl/server";
import { legalContent, type LegalPage } from "@/content/legal";
import type { Locale } from "@/lib/types";

export async function LegalPageView({ page, locale, title }: { page: LegalPage; locale: Locale; title: string }) {
  const t = await getTranslations({ locale, namespace: "legal" });
  return (
    <article className="container-page max-w-3xl pt-12 pb-24">
      <h1 className="text-4xl">{title}</h1>
      <p className="mt-4 rounded-xs bg-lin-100 px-4 py-3 text-sm text-ink-700">{t("draft")}</p>
      {legalContent[page][locale].map((s) => (
        <section key={s.title} className="mt-8">
          <h2 className="text-xl">{s.title}</h2>
          <p className="mt-2 leading-relaxed text-ink-700">{s.body}</p>
        </section>
      ))}
    </article>
  );
}
