"use client";

import { Loader2, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState, useEffect, useMemo, useState } from "react";
import { createBookingAction, type BookingFormState } from "@/app/[locale]/reserver/actions";
import { diffDays, eachNight } from "@/lib/engine/dates";
import { minStay, PERIOD_NIGHTS, quote } from "@/lib/engine/pricing";
import { cn, formatDate, formatXOF, t as tr } from "@/lib/format";
import type { ISODate, PublicUnit, Rate } from "@/lib/types";
import { RangeCalendar } from "./RangeCalendar";

interface PropertyOption {
  id: string;
  slug: string;
  name: string;
  city: string;
  extras?: string;
}

interface Props {
  locale: "fr" | "en";
  today: ISODate;
  horizon: ISODate;
  expiryHours: number;
  properties: PropertyOption[];
  units: PublicUnit[];
  rates: Rate[];
  initial: { property?: string; unit?: string; from?: string; to?: string };
}

export function BookingWidget({ locale, today, horizon, expiryHours, properties, units, rates, initial }: Props) {
  const t = useTranslations("booking");
  const tp = useTranslations("period");

  const initialProperty = properties.find((p) => p.slug === initial.property) ?? properties[0];
  const [propertyId, setPropertyId] = useState(initialProperty?.id);
  const propertyUnits = units.filter((u) => u.property_id === propertyId);
  const [unitId, setUnitId] = useState<string | undefined>(
    () => units.find((u) => u.property_id === initialProperty?.id && u.slug === initial.unit)?.id,
  );
  const unit = propertyUnits.find((u) => u.id === unitId);
  const property = properties.find((p) => p.id === propertyId);

  const [checkIn, setCheckIn] = useState<ISODate | null>(initial.from ?? null);
  const [checkOut, setCheckOut] = useState<ISODate | null>(initial.to ?? null);

  // Disponibilités de la propriété (nuits indisponibles par unité)
  const [availability, setAvailability] = useState<{ slug: string; units: Record<string, ISODate[]> } | null>(null);
  useEffect(() => {
    if (!property) return;
    let cancelled = false;
    fetch(`/api/availability?property=${encodeURIComponent(property.slug)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => !cancelled && setAvailability({ slug: property.slug, units: data.units ?? {} }))
      .catch(() => !cancelled && setAvailability({ slug: property.slug, units: {} }));
    return () => {
      cancelled = true;
    };
  }, [property]);
  const loading = !availability || availability.slug !== property?.slug;
  const blocked = useMemo(
    () => new Set(unitId && !loading ? availability?.units[unitId] ?? [] : []),
    [availability, unitId, loading],
  );

  // Garder l'URL partageable (?property=&unit=&from=&to=)
  useEffect(() => {
    const params = new URLSearchParams();
    if (property) params.set("property", property.slug);
    if (unit) params.set("unit", unit.slug);
    if (checkIn) params.set("from", checkIn);
    if (checkOut) params.set("to", checkOut);
    window.history.replaceState(null, "", `${window.location.pathname}?${params}`);
  }, [property, unit, checkIn, checkOut]);

  const datesConflict = checkIn && checkOut ? eachNight(checkIn, checkOut).some((n) => blocked.has(n)) : false;
  const q = unit && checkIn && checkOut ? quote(unit.id, checkIn, checkOut, rates) : null;
  const unitMinStay = unit ? minStay(unit.id, rates) : null;
  const ready = !!(q?.ok && !datesConflict && !loading);

  const [state, formAction, pending] = useActionState<BookingFormState, FormData>(createBookingAction, {});

  function chooseProperty(id: string) {
    setPropertyId(id);
    setUnitId(undefined);
    setCheckIn(null);
    setCheckOut(null);
  }

  function chooseUnit(id: string) {
    setUnitId(id);
    // On conserve les dates ; le calendrier signalera si elles ne conviennent plus.
  }

  const fromPrice = (uId: string) => {
    const nightly = rates.filter((r) => r.unit_id === uId && r.is_active).map((r) => ({ amount: r.amount, period: r.period, min: r.min_nights, n: r.amount / PERIOD_NIGHTS[r.period] }));
    if (!nightly.length) return null;
    return nightly.reduce((a, b) => (b.min < a.min || (b.min === a.min && b.n < a.n) ? b : a));
  };

  const fieldError = (name: string) => state.fields?.includes(name);

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="space-y-8">
        {/* 1. Établissement */}
        {properties.length > 1 && (
          <fieldset>
            <legend className="font-display text-2xl">{t("property")}</legend>
            <div className="mt-3 inline-flex rounded-xs border border-ink-900/15 bg-white p-1">
              {properties.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => chooseProperty(p.id)}
                  aria-pressed={p.id === propertyId}
                  className={cn(
                    "rounded-xs px-5 py-2 text-sm font-medium transition-colors",
                    p.id === propertyId ? "bg-ink-900 text-white" : "text-ink-700 hover:bg-lin-100",
                  )}
                >
                  {p.city}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {/* 2. Formule */}
        <fieldset>
          <legend className="font-display text-2xl">{t("chooseUnit")}</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {propertyUnits.map((u) => {
              const price = fromPrice(u.id);
              const selected = u.id === unitId;
              return (
                <label
                  key={u.id}
                  className={cn(
                    "card flex cursor-pointer items-start gap-3 p-4 transition-colors",
                    selected ? "border-marine-500 ring-2 ring-marine-500/30" : "hover:border-ink-900/25",
                  )}
                >
                  <input type="radio" name="unit_choice" value={u.id} checked={selected} onChange={() => chooseUnit(u.id)} className="mt-1 accent-marine-500" />
                  <span className="flex-1">
                    <span className="block font-medium">{tr(u.name, locale)}</span>
                    <span className="mt-0.5 flex items-center gap-1 text-xs text-ink-500">
                      <Users className="size-3.5" aria-hidden /> {u.max_guests}
                    </span>
                    {price && (
                      <span className="mt-1 block text-sm text-ink-700">
                        {formatXOF(price.amount, locale)} {tp(price.period)}
                      </span>
                    )}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* 3. Dates */}
        <fieldset>
          <legend className="font-display text-2xl">{t("dates")}</legend>
          <p className="mt-1 text-sm text-ink-700" aria-live="polite">
            {!unit
              ? t("chooseUnit")
              : loading
                ? t("loading")
                : !checkIn
                  ? t("selectCheckIn")
                  : !checkOut
                    ? t("selectCheckOut")
                    : `${formatDate(checkIn, locale)} → ${formatDate(checkOut, locale)}`}
            {unitMinStay && unitMinStay > 1 ? ` · ${t("minStay", { count: unitMinStay })}` : ""}
          </p>
          <div className="card mt-4 p-4 sm:p-6">
            <RangeCalendar
              locale={locale}
              today={today}
              horizon={horizon}
              blocked={blocked}
              checkIn={checkIn}
              checkOut={checkOut}
              onChange={(a, b) => {
                setCheckIn(a);
                setCheckOut(b);
              }}
              labels={{ prev: t("prevMonth"), next: t("nextMonth"), unavailable: t("unavailable") }}
              disabled={!unit || loading}
            />
            {(checkIn || checkOut) && (
              <button type="button" onClick={() => { setCheckIn(null); setCheckOut(null); }} className="mt-4 text-sm font-medium text-marine-600 underline underline-offset-4">
                {t("clearDates")}
              </button>
            )}
          </div>
        </fieldset>
      </div>

      {/* 4. Récapitulatif + coordonnées */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <form action={formAction} className="card space-y-5 p-6">
          <h2 className="text-xl">{t("summary")}</h2>
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="unit_id" value={unit?.id ?? ""} />
          <input type="hidden" name="check_in" value={checkIn ?? ""} />
          <input type="hidden" name="check_out" value={checkOut ?? ""} />

          <div className="text-sm">
            {property && <p className="font-medium">{property.name} — {property.city}</p>}
            {unit && <p className="text-ink-700">{tr(unit.name, locale)}</p>}
            {checkIn && checkOut && (
              <p className="mt-1 text-ink-700">
                {formatDate(checkIn, locale)} → {formatDate(checkOut, locale)} · {t("nights", { count: diffDays(checkIn, checkOut) })}
              </p>
            )}
          </div>

          {datesConflict && <p className="rounded-xs bg-red-50 p-3 text-sm text-red-800">{t("datesTaken")}</p>}
          {q && !q.ok && q.reason === "NO_RATE" && (
            <p className="rounded-xs bg-amber-50 p-3 text-sm text-amber-900">
              {t("noRate")} {unitMinStay ? t("minStay", { count: unitMinStay }) : ""}
            </p>
          )}
          {q?.ok && !datesConflict && (
            <div className="border-t border-ink-900/10 pt-4">
              <ul className="space-y-1 text-sm text-ink-700">
                {q.lines.map((l) => (
                  <li key={l.rate_id} className="flex justify-between gap-2">
                    <span>
                      {formatXOF(l.amount, locale)} {tp(l.period)} × {t("nights", { count: l.nights })}
                    </span>
                    <span>{formatXOF(l.subtotal, locale)}</span>
                  </li>
                ))}
                {q.capped_at && (
                  <li className="flex justify-between gap-2 text-atlantic-700">
                    <span>{t("capped", { count: q.capped_at.nights })}</span>
                    <span>−{formatXOF(q.lines.reduce((s, l) => s + l.subtotal, 0) - q.total, locale)}</span>
                  </li>
                )}
              </ul>
              <p className="mt-3 flex items-baseline justify-between text-lg font-medium">
                <span>{t("total")}</span>
                <span>{formatXOF(q.total, locale)}</span>
              </p>
              {property?.extras && <p className="mt-2 text-sm text-ink-700">{t("extras", { extras: property.extras })}</p>}
            </div>
          )}

          <fieldset disabled={!ready || pending} className="space-y-4 border-t border-ink-900/10 pt-4 disabled:opacity-60">
            <legend className="sr-only">{t("yourDetails")}</legend>
            <p className="font-medium">{t("yourDetails")}</p>
            <div>
              <label htmlFor="guest_name" className="field-label">{t("name")}</label>
              <input id="guest_name" name="guest_name" required minLength={2} maxLength={120} autoComplete="name" className={cn("field", fieldError("guest_name") && "border-red-500")} />
            </div>
            <div>
              <label htmlFor="guest_email" className="field-label">{t("email")}</label>
              <input id="guest_email" name="guest_email" type="email" required autoComplete="email" className={cn("field", fieldError("guest_email") && "border-red-500")} />
            </div>
            <div>
              <label htmlFor="guest_phone" className="field-label">{t("phone")}</label>
              <input id="guest_phone" name="guest_phone" type="tel" required autoComplete="tel" placeholder="+221 …" aria-describedby="phone-hint" className={cn("field", fieldError("guest_phone") && "border-red-500")} />
              <p id="phone-hint" className="mt-1 text-xs text-ink-500">{t("phoneHint")}</p>
            </div>
            <div>
              <label htmlFor="guests" className="field-label">{t("guests")}</label>
              <select id="guests" name="guests" className="field" defaultValue="1" key={unit?.id}>
                {Array.from({ length: unit?.max_guests ?? 1 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>{i + 1}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="message" className="field-label">{t("message")}</label>
              <textarea id="message" name="message" rows={3} maxLength={1500} placeholder={t("messagePlaceholder")} className="field" />
            </div>
            <div className="hidden" aria-hidden>
              <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
            </div>
            <label className="flex items-start gap-2 text-sm text-ink-700">
              <input type="checkbox" name="consent" required className="mt-1 accent-marine-500" />
              <span>{t("consent")}</span>
            </label>

            {state.error && (
              <p role="alert" className="rounded-xs bg-red-50 p-3 text-sm text-red-800">
                {t(`errors.${state.error}`)}
              </p>
            )}

            <button type="submit" className="btn-primary w-full">
              {pending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden /> {t("submitting")}
                </>
              ) : (
                t("submit")
              )}
            </button>
            <p className="text-xs text-ink-500">{t("paymentNote", { hours: expiryHours })}</p>
          </fieldset>
        </form>
      </aside>
    </div>
  );
}
