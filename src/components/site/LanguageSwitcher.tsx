"use client";

import { useLocale } from "next-intl";
import { useParams, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

export function LanguageSwitcher({ label }: { label: string }) {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const next = locale === "fr" ? "en" : "fr";

  function switchLocale() {
    const query = Object.fromEntries(searchParams.entries());
    startTransition(() => {
      router.replace(
        // @ts-expect-error — les params correspondent toujours au pathname courant
        { pathname, params, query },
        { locale: next },
      );
    });
  }

  return (
    <div className="flex items-center text-[15px]">
      {routing.locales.map((code) =>
        code === locale ? (
          <span key={code} className="px-2 font-semibold uppercase">{code}</span>
        ) : (
          <button
            key={code}
            type="button"
            onClick={switchLocale}
            disabled={pending}
            lang={code}
            aria-label={label}
            title={label}
            className="flex h-11 min-w-11 items-center justify-center uppercase opacity-80 underline-offset-8 hover:underline hover:opacity-100"
          >
            {code}
          </button>
        ),
      )}
    </div>
  );
}
