"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { maxCheckOut } from "@/lib/engine/availability";
import { addDays } from "@/lib/engine/dates";
import { cn } from "@/lib/format";
import type { ISODate } from "@/lib/types";

interface Props {
  locale: string;
  today: ISODate;
  horizon: ISODate;
  /** Nuits indisponibles (une date = la nuit qui commence ce jour-là). */
  blocked: Set<ISODate>;
  checkIn: ISODate | null;
  checkOut: ISODate | null;
  onChange: (checkIn: ISODate | null, checkOut: ISODate | null) => void;
  labels: { prev: string; next: string; unavailable: string };
  disabled?: boolean;
}

function monthStart(date: ISODate): ISODate {
  return `${date.slice(0, 7)}-01`;
}

function addMonths(month: ISODate, n: number): ISODate {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 10);
}

function monthDays(month: ISODate): (ISODate | null)[] {
  const [y, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const offset = (first.getUTCDay() + 6) % 7; // lundi = 0
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return [...Array(offset).fill(null), ...Array.from({ length: count }, (_, i) => addDays(month, i))];
}

export function RangeCalendar({ locale, today, horizon, blocked, checkIn, checkOut, onChange, labels, disabled }: Props) {
  const [month, setMonth] = useState(() => monthStart(checkIn ?? today));
  const fmtLocale = locale === "en" ? "en-GB" : "fr-FR";
  const weekdays = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) =>
        new Intl.DateTimeFormat(fmtLocale, { weekday: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2024, 0, 1 + i))),
      ),
    [fmtLocale],
  );
  const selectingCheckOut = checkIn != null && checkOut == null;
  const maxOut = selectingCheckOut ? maxCheckOut(checkIn, blocked, horizon) : null;

  function canCheckIn(d: ISODate) {
    return d >= today && d < horizon && !blocked.has(d);
  }

  function isDisabled(d: ISODate) {
    if (selectingCheckOut && d > checkIn! && maxOut && d <= maxOut) return false;
    return !canCheckIn(d);
  }

  function select(d: ISODate) {
    if (selectingCheckOut && d > checkIn! && maxOut && d <= maxOut) return onChange(checkIn, d);
    if (canCheckIn(d)) onChange(d, null);
  }

  const months = [month, addMonths(month, 1)];
  const canPrev = month > monthStart(today);
  const canNext = addMonths(month, 1) < monthStart(horizon);

  return (
    <div className={cn("relative", disabled && "pointer-events-none opacity-50")}>
      <div className="absolute inset-x-0 top-0 flex justify-between">
        <button type="button" onClick={() => setMonth(addMonths(month, -1))} disabled={!canPrev} aria-label={labels.prev} className="flex size-9 items-center justify-center rounded-full hover:bg-lin-100 disabled:opacity-30">
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <button type="button" onClick={() => setMonth(addMonths(month, 1))} disabled={!canNext} aria-label={labels.next} className="flex size-9 items-center justify-center rounded-full hover:bg-lin-100 disabled:opacity-30">
          <ChevronRight className="size-5" aria-hidden />
        </button>
      </div>
      <div className="grid gap-8 md:grid-cols-2">
        {months.map((m, mi) => (
          <div key={m} className={mi === 1 ? "hidden md:block" : undefined}>
            <p className="mb-3 h-9 text-center font-semibold leading-9 capitalize">
              {new Intl.DateTimeFormat(fmtLocale, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${m}T00:00:00Z`))}
            </p>
            <div className="grid grid-cols-7 text-center text-xs text-ink-500" aria-hidden>
              {weekdays.map((w) => (
                <span key={w} className="py-1">{w}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-y-1" role="grid">
              {monthDays(m).map((d, i) => {
                if (!d) return <span key={`e${i}`} />;
                const off = isDisabled(d);
                const isStart = d === checkIn;
                const isEnd = d === checkOut;
                const inRange = checkIn && checkOut && d > checkIn && d < checkOut;
                const nightBlocked = blocked.has(d) && d >= today;
                return (
                  <button
                    key={d}
                    type="button"
                    disabled={off}
                    onClick={() => select(d)}
                    aria-pressed={isStart || isEnd}
                    aria-label={`${new Intl.DateTimeFormat(fmtLocale, { dateStyle: "full", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`))}${nightBlocked ? ` — ${labels.unavailable}` : ""}`}
                    className={cn(
                      "mx-auto flex size-10 items-center justify-center rounded-full text-sm transition-colors",
                      off ? "cursor-not-allowed text-ink-500/50" : "hover:bg-lin-200",
                      nightBlocked && "line-through decoration-ink-500/60",
                      inRange && "rounded-none bg-marine-400/20 w-full",
                      (isStart || isEnd) && "bg-marine-500 font-semibold text-white hover:bg-marine-600",
                      d === today && !(isStart || isEnd) && "ring-1 ring-ink-900/20",
                    )}
                  >
                    {Number(d.slice(8))}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
