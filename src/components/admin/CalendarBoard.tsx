"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { createBlockAction, deleteBlockAction } from "@/app/admin/actions";
import { plural } from "@/lib/admin";
import { addDays, diffDays, eachNight } from "@/lib/engine/dates";
import { cn, formatDate } from "@/lib/format";
import type { ISODate } from "@/lib/types";
import { ActionForm, SubmitButton } from "./ActionForm";

export interface BoardRoom {
  id: string;
  name: string;
  /** Chambre seule, puis formules qui la contiennent. */
  options: { id: string; name: string; bookable: boolean }[];
}
export interface BoardHouse {
  id: string;
  name: string;
  rooms: BoardRoom[];
}
export interface BoardBar {
  key: string;
  roomId: string;
  start: ISODate;
  end: ISODate;
  label: string;
  detail: string;
  className: string;
  href?: string;
  blockId?: string;
}

const day = (d: ISODate, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) => formatDate(d, "fr", opts);

/**
 * Une ligne par chambre. Une formule (villa entière) apparaît sur chacune de ses chambres.
 * Toucher une nuit libre puis une autre choisit des dates ; toucher une barre montre son détail.
 */
export function CalendarBoard({ houses, bars, from, days, today }: { houses: BoardHouse[]; bars: BoardBar[]; from: ISODate; days: number; today: ISODate }) {
  const [sel, setSel] = useState<{ room: BoardRoom; house: string; a: ISODate; b: ISODate } | null>(null);
  const [open, setOpen] = useState<BoardBar | null>(null);
  const to = addDays(from, days);
  const nights = eachNight(from, to);
  const months = nights.reduce<{ label: string; span: number }[]>((acc, d) => {
    const label = day(d, { month: "long", year: "numeric" });
    const last = acc[acc.length - 1];
    if (last?.label === label) last.span += 1;
    else acc.push({ label, span: 1 });
    return acc;
  }, []);
  const taken = (roomId: string, a: ISODate, b: ISODate) => bars.some((x) => x.roomId === roomId && x.start <= b && x.end > a);

  function pick(room: BoardRoom, house: string, d: ISODate) {
    setOpen(null);
    const extend = sel && sel.room.id === room.id && d > sel.a && !taken(room.id, sel.a, d);
    setSel(extend ? { ...sel, b: d } : { room, house, a: d, b: d });
  }
  const close = () => {
    setSel(null);
    setOpen(null);
  };
  const cols = { gridTemplateColumns: `repeat(${days}, minmax(0, 1fr))` };
  const name = "sticky left-0 z-20 w-28 shrink-0 border-r border-ink-900/10 px-3 sm:w-48 sm:px-4";

  return (
    <div onKeyDown={(e) => e.key === "Escape" && close()}>
      <div className="card overflow-x-auto">
        <div style={{ minWidth: `${days * 42 + 112}px` }}>
          <div className="flex border-b border-ink-900/10">
            <div className={cn(name, "bg-white")} />
            <div className="min-w-0 flex-1">
              <div className="grid" style={cols}>
                {months.map((m) => (
                  <div key={m.label} style={{ gridColumn: `span ${m.span}` }} className="overflow-hidden border-l border-ink-900/10 px-2 pt-2 text-sm font-semibold whitespace-nowrap first:border-l-0">{m.span > 2 ? m.label : ""}</div>
                ))}
              </div>
              <div className="grid" style={cols}>
                {nights.map((d) => (
                  <div key={d} className={cn("py-1.5 text-center text-sm leading-tight", [0, 6].includes(new Date(`${d}T12:00:00Z`).getUTCDay()) && "bg-lin-100")}>
                    <span className="block text-ink-500">{day(d, { weekday: "narrow" })}</span>
                    <span className={cn("mx-auto grid size-7 place-items-center rounded-full tabular-nums", d === today && "bg-marine-500 font-semibold text-white")}>{Number(d.slice(8))}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {houses.map((h) => (
            <div key={h.id}>
              <div className="border-b border-ink-900/10 bg-lin-200"><p className="sticky left-0 w-max px-3 py-2 font-semibold text-marine-600 sm:px-4">{h.name}</p></div>
              {h.rooms.map((room) => (
                <div key={room.id} className="flex border-b border-ink-900/10 last:border-b-0">
                  <div className={cn(name, "flex items-center bg-white py-2 text-sm leading-snug sm:text-base")}>{room.name}</div>
                  <div className="relative grid h-14 min-w-0 flex-1" style={cols}>
                    {nights.map((d) => {
                      const on = sel?.room.id === room.id && d >= sel.a && d <= sel.b;
                      const past = d < today;
                      return (
                        <button
                          key={d}
                          type="button"
                          tabIndex={-1}
                          disabled={past || taken(room.id, d, d)}
                          aria-label={`${room.name}, nuit du ${day(d)}`}
                          onClick={() => pick(room, h.name, d)}
                          className={cn("border-l border-ink-900/8 first:border-l-0 enabled:cursor-pointer enabled:hover:bg-soleil-400/30", past && "bg-lin-50", on && "bg-soleil-400/60 enabled:hover:bg-soleil-400/60")}
                        />
                      );
                    })}
                    {bars.filter((b) => b.roomId === room.id && b.start < to && b.end >= from).map((b) => {
                      // Milieu de la case d'arrivée → milieu de la case de départ.
                      const left = b.start < from ? 0 : diffDays(from, b.start) + 0.5;
                      const right = b.end >= to ? days : diffDays(from, b.end) + 0.5;
                      return (
                        <button
                          key={b.key}
                          type="button"
                          onClick={() => {
                            setSel(null);
                            setOpen(b);
                          }}
                          title={`${b.label}, ${b.detail}`}
                          style={{ left: `calc(${(left / days) * 100}% + 1px)`, width: `calc(${((right - left) / days) * 100}% - 2px)` }}
                          className={cn("absolute inset-y-2 z-10 cursor-pointer truncate px-2.5 text-left text-sm font-medium", b.start >= from && "rounded-l-full pl-3.5", b.end < to && "rounded-r-full", open && (open.blockId ? open.blockId === b.blockId : open.key.split("|")[0] === b.key.split("|")[0]) && "outline-2 outline-offset-1 outline-nuit-900", b.className)}
                        >
                          {b.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {(sel || open) && (
        <div role="region" aria-label="Détail" aria-live="polite" className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 border-t border-ink-900/15 bg-white shadow-[0_-8px_24px_rgb(16_36_74/0.12)] lg:bottom-0 lg:left-64">
          <div className="mx-auto flex max-w-6xl items-start gap-4 px-4 py-4 sm:px-8">
            <div className="min-w-0 flex-1">
              {sel ? <Selection key={sel.room.id} sel={sel} onDone={close} /> : open && <BarDetail bar={open} onDone={close} />}
            </div>
            <button type="button" onClick={close} aria-label="Fermer" className="-mt-1 grid size-11 shrink-0 place-items-center"><X className="size-5" aria-hidden /></button>
          </div>
        </div>
      )}
    </div>
  );
}

function Selection({ sel, onDone }: { sel: { room: BoardRoom; house: string; a: ISODate; b: ISODate }; onDone: () => void }) {
  const [unit, setUnit] = useState(sel.room.id);
  const [blocking, setBlocking] = useState(false);
  const end = addDays(sel.b, 1);
  const option = sel.room.options.find((o) => o.id === unit);
  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
      <div>
        <p className="text-lg font-semibold">Du {day(sel.a)} au {day(end)}</p>
        <p className="text-ink-700">{plural(diffDays(sel.a, end), "nuit")}, {sel.house}{sel.a === sel.b && ". Touchez une autre nuit pour allonger."}</p>
      </div>
      {sel.room.options.length > 1 && (
        <div>
          <label htmlFor="cal-unit" className="field-label">Pour</label>
          <select id="cal-unit" value={unit} onChange={(e) => setUnit(e.target.value)} className="field py-2">
            {sel.room.options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </div>
      )}
      {blocking ? (
        <ActionForm
          action={async (state, fd) => {
            const res = await createBlockAction(state, fd);
            if (res.ok) onDone();
            return res;
          }}
          className="flex flex-1 flex-wrap items-end gap-3"
        >
          <input type="hidden" name="unit_id" value={unit} />
          <input type="hidden" name="start_date" value={sel.a} />
          <input type="hidden" name="end_date" value={end} />
          <div className="min-w-48 flex-1">
            <label htmlFor="cal-reason" className="field-label">Raison (facultatif)</label>
            <input id="cal-reason" name="reason" maxLength={200} autoFocus placeholder="Travaux, famille" className="field py-2" />
          </div>
          <SubmitButton>Bloquer</SubmitButton>
        </ActionForm>
      ) : (
        <div className="flex flex-wrap gap-2">
          {option?.bookable && <Link href={`/admin/reservations/nouvelle?unit=${unit}&from=${sel.a}&to=${end}`} className="btn-primary px-5 py-2.5">Ajouter une réservation</Link>}
          <button type="button" onClick={() => setBlocking(true)} className="btn-secondary px-5 py-2.5">Bloquer ces dates</button>
        </div>
      )}
    </div>
  );
}

function BarDetail({ bar, onDone }: { bar: BoardBar; onDone: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div>
        <p className="text-lg font-semibold">{bar.label}</p>
        <p className="text-ink-700">{bar.detail}</p>
      </div>
      {bar.href && <Link href={bar.href} className="btn-primary px-5 py-2.5">Ouvrir la réservation</Link>}
      {bar.blockId && (
        <form
          action={async (fd) => {
            await deleteBlockAction(fd);
            onDone();
          }}
        >
          <input type="hidden" name="id" value={bar.blockId} />
          <SubmitButton variant="secondary">Rouvrir ces dates</SubmitButton>
        </form>
      )}
    </div>
  );
}
