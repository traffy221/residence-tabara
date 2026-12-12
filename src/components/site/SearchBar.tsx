"use client";

import { useState } from "react";

interface Props {
  action: string;
  today: string;
  properties: { slug: string; label: string }[];
  labels: { where: string; from: string; to: string; submit: string };
}

const nextDay = (d: string) => new Date(Date.parse(`${d}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

/** Recherche de l'accueil : simple formulaire GET vers la page de réservation (fonctionne sans JavaScript). */
export function SearchBar({ action, today, properties, labels }: Props) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const input = "mt-0.5 block h-7 w-full min-w-0 bg-transparent text-base text-ink-900 focus:outline-none";
  const cell = "block px-6 py-4 focus-within:bg-lin-100";

  return (
    <form
      action={action}
      className="grid overflow-hidden rounded-xs bg-white text-left  sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_auto] lg:divide-x lg:divide-ink-900/10"
    >
      <label className={`${cell} border-b border-ink-900/10 sm:col-span-2 lg:col-span-1 lg:border-b-0`}>
        <span className="text-sm text-ink-700">{labels.where}</span>
        <select name="property" className={input}>
          {properties.map((p) => (
            <option key={p.slug} value={p.slug}>{p.label}</option>
          ))}
        </select>
      </label>
      <label className={`${cell} border-b border-ink-900/10 sm:border-r lg:border-b-0`}>
        <span className="text-sm text-ink-700">{labels.from}</span>
        <input
         
          type="date"
          name="from"
          min={today}
          value={from}
          onChange={(e) => {
            const value = e.target.value;
            setFrom(value);
            if (value && to && to <= value) setTo(nextDay(value));
          }}
          className={input}
        />
      </label>
      <label className={`${cell} border-b border-ink-900/10 lg:border-b-0`}>
        <span className="text-sm text-ink-700">{labels.to}</span>
        <input type="date" name="to" min={nextDay(from || today)} value={to} onChange={(e) => setTo(e.target.value)} className={input} />
      </label>
      <button type="submit" className="bg-soleil-500 px-9 py-5 text-base font-medium text-nuit-900 transition-colors hover:bg-soleil-400 sm:col-span-2 lg:col-span-1">
        {labels.submit}
      </button>
    </form>
  );
}
