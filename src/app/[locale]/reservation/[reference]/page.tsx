import { CheckCircle2, Clock, Info } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CopyButton } from "@/components/booking/CopyButton";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import type { AppLocale } from "@/i18n/routing";
import { getBookingForGuest } from "@/lib/data/bookings";
import { getBankDetails, getCatalog, getWhatsappNumber } from "@/lib/data/catalog";
import { cn, formatDate, formatXOF, t as tr, whatsappLink } from "@/lib/format";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function ConfirmationPage({ params, searchParams }: PageProps<"/[locale]/reservation/[reference]">) {
  const { locale, reference } = (await params) as { locale: AppLocale; reference: string };
  setRequestLocale(locale);
  const sp = await searchParams;
  const token = typeof sp.t === "string" ? sp.t : "";
  const [t, tw, booking] = await Promise.all([
    getTranslations("confirmation"),
    getTranslations("whatsapp"),
    getBookingForGuest(decodeURIComponent(reference), token),
  ]);

  if (!booking) {
    return (
      <div className="container-page max-w-2xl py-24 text-center">
        <h1 className="text-3xl">{t("notFound")}</h1>
      </div>
    );
  }

  const [catalog, bank, whatsapp] = await Promise.all([getCatalog(), getBankDetails(), getWhatsappNumber()]);
  const unit = catalog.units.find((u) => u.id === booking.unit_id);
  const property = catalog.properties.find((p) => p.id === booking.property_id);
  const pending = booking.status === "pending_payment";
  const hasBank = !!(bank && (bank.iban || bank.rib));

  const statusTone = {
    pending_payment: "bg-amber-100 text-amber-900",
    confirmed: "bg-atlantic-500/15 text-atlantic-700",
    cancelled: "bg-red-100 text-red-800",
    expired: "bg-ink-900/10 text-ink-700",
  }[booking.status];

  return (
    <div className="container-page max-w-3xl py-10">
      <div className="flex items-center gap-3">
        {booking.status === "confirmed" ? (
          <CheckCircle2 className="size-8 text-atlantic-500" aria-hidden />
        ) : (
          <Clock className="size-8 text-marine-500" aria-hidden />
        )}
        <h1 className="text-3xl">{t("title")}</h1>
      </div>
      <span className={cn("mt-4 inline-block rounded-full px-3 py-1 text-xs font-medium", statusTone)}>
        {t(`status.${booking.status}`)}
      </span>
      {pending && <p className="mt-4 text-lg text-ink-700">{t("intro", { name: booking.guest_name })}</p>}

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section className="card p-6">
          <p className="text-sm text-ink-500">{t("reference")}</p>
          <p className="mt-1 flex items-center gap-2 font-mono text-2xl font-medium tracking-wider">
            {booking.reference}
            <CopyButton value={booking.reference} />
          </p>
          {pending && <p className="mt-1 text-sm text-ink-700">{t("referenceHint")}</p>}
          <p className="mt-6 text-sm text-ink-500">{t("amount")}</p>
          <p className="mt-1 text-2xl font-medium">{formatXOF(booking.total_amount, locale)}</p>
          {pending && booking.expires_at && (
            <p className="mt-3 flex gap-2 rounded-xs bg-lin-100 p-3 text-sm text-ink-700">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
              {t("deadline", { date: formatDate(booking.expires_at, locale, { dateStyle: "full", timeStyle: "short" }) })}
            </p>
          )}
        </section>

        <section className="card p-6">
          <h2 className="text-lg">{t("stay")}</h2>
          <div className="mt-3 space-y-1 text-sm">
            <p className="font-medium">{property?.name} — {property?.city}</p>
            <p className="text-ink-700">{unit ? tr(unit.name, locale) : ""}</p>
            <p className="text-ink-700">
              {formatDate(booking.check_in, locale, { dateStyle: "full" })} → {formatDate(booking.check_out, locale, { dateStyle: "full" })}
            </p>
            <p className="text-ink-700">{t("guests", { count: booking.guests })}</p>
          </div>
        </section>
      </div>

      {pending && (
        <>
          <section className="card mt-6 p-6">
            <h2 className="text-lg">{t("bankTitle")}</h2>
            {hasBank ? (
              <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                {(["holder", "bank", "iban", "rib", "bic"] as const).map((k) =>
                  bank?.[k] ? (
                    <div key={k}>
                      <dt className="text-xs text-ink-500">{t(k)}</dt>
                      <dd className="flex items-center gap-2 font-mono text-sm">
                        {bank[k]} {(k === "iban" || k === "rib") && <CopyButton value={bank[k]!} />}
                      </dd>
                    </div>
                  ) : null,
                )}
                {bank?.note && <p className="text-sm text-ink-700 sm:col-span-2">{bank.note}</p>}
              </dl>
            ) : (
              <p className="mt-2 text-ink-700">{t("bankMissing")}</p>
            )}
          </section>

          <section className="mt-8">
            <h2 className="text-lg">{t("next")}</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-ink-700">
              <li>{t("next1")}</li>
              <li>{t("next2")}</li>
              <li>{t("next3")}</li>
            </ol>
            {whatsapp && (
              <a
                href={whatsappLink(whatsapp, tw("proofMessage", { reference: booking.reference }))}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp mt-6"
              >
                <WhatsAppIcon className="size-4" /> {t("sendProof")}
              </a>
            )}
          </section>
        </>
      )}
    </div>
  );
}
