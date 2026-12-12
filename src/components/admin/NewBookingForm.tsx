"use client";

import { useState } from "react";
import { createManualBookingAction } from "@/app/admin/actions";
import { plural } from "@/lib/admin";
import { addDays, diffDays, overlaps } from "@/lib/engine/dates";
import { quote } from "@/lib/engine/pricing";
import { formatXOF } from "@/lib/format";
import type { Rate } from "@/lib/types";
import { ActionForm, SubmitButton } from "./ActionForm";

interface UnitOption {
  id: string;
  name: string;
  house: string;
  max: number;
  busy: [string, string][];
}

export function NewBookingForm({ units, rates, today, expiryHours, initial }: { units: UnitOption[]; rates: Rate[]; today: string; expiryHours: number; initial: { unit: string; from: string; to: string } }) {
  // Champs contrôlés : React vide les champs libres après l'envoi, une erreur ferait tout ressaisir.
  const [v, setV] = useState({ unit_id: initial.unit, check_in: initial.from, check_out: initial.to, guests: "1", guest_name: "", guest_phone: "", guest_email: "", locale: "fr", admin_notes: "", status: "confirmed", notify: true });
  const [amount, setAmount] = useState<string | null>(null); // null = prix calculé
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setV((s) => ({ ...s, [k]: e.target.value }));
  const field = (k: Exclude<keyof typeof v, "notify">) => ({ id: k, name: k, value: v[k], onChange: set(k), className: "field" });

  const unit = units.find((u) => u.id === v.unit_id);
  const dated = Boolean(v.check_in && v.check_out && v.check_out > v.check_in);
  const q = unit && dated ? quote(unit.id, v.check_in, v.check_out, rates) : null;
  const busy = Boolean(unit && dated && unit.busy.some(([a, b]) => overlaps(v.check_in, v.check_out, a, b)));
  const computed = q?.ok ? String(q.total) : "";
  const houses = [...new Set(units.map((u) => u.house))];

  return (
    <ActionForm action={createManualBookingAction} className="max-w-3xl space-y-10">
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-lg font-semibold">Séjour</legend>
        <div className="sm:col-span-2">
          <label htmlFor="unit_id" className="field-label">Chambre ou formule</label>
          <select required {...field("unit_id")}>
            <option value="" disabled>Choisir</option>
            {houses.map((h) => <optgroup key={h} label={h}>{units.filter((u) => u.house === h).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</optgroup>)}
          </select>
        </div>
        <div><label htmlFor="check_in" className="field-label">Arrivée</label><input type="date" required min={today} {...field("check_in")} /></div>
        <div><label htmlFor="check_out" className="field-label">Départ</label><input type="date" required min={addDays(v.check_in || today, 1)} {...field("check_out")} /></div>
        <div>
          <label htmlFor="guests" className="field-label">Personnes</label>
          <input type="number" inputMode="numeric" required min={1} max={unit?.max} {...field("guests")} />
          {unit && <p className="mt-1 text-sm text-ink-500">{plural(unit.max, "personne")} au maximum</p>}
        </div>
        <div>
          <label htmlFor="total_amount" className="field-label">Prix total (FCFA)</label>
          <input id="total_amount" name="total_amount" type="number" inputMode="numeric" min={0} required value={amount ?? computed} onChange={(e) => setAmount(e.target.value)} className="field tabular-nums" />
          <p className="mt-1 text-sm text-ink-500">
            {q?.ok && amount !== null && amount !== computed ? (
              <button type="button" onClick={() => setAmount(null)} className="underline">Revenir au tarif : {formatXOF(q.total)}</button>
            ) : q?.ok ? `${plural(diffDays(v.check_in, v.check_out), "nuit")} au tarif du site. Vous pouvez le changer.` : q ? "Aucun tarif pour cette durée : indiquez le prix convenu." : "Calculé dès que les dates sont choisies."}
          </p>
        </div>
        {unit && busy && <p role="alert" className="rounded-xs bg-red-100 px-4 py-3 text-red-950 sm:col-span-2">Ces dates ne sont pas libres pour {unit.name}.</p>}
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-lg font-semibold">Client</legend>
        <div><label htmlFor="guest_name" className="field-label">Nom</label><input required minLength={2} maxLength={120} autoComplete="off" {...field("guest_name")} /></div>
        <div><label htmlFor="guest_phone" className="field-label">Téléphone ou WhatsApp</label><input type="tel" required autoComplete="off" placeholder="+221 77 000 00 00" {...field("guest_phone")} /></div>
        <div><label htmlFor="guest_email" className="field-label">Email (facultatif)</label><input type="email" autoComplete="off" {...field("guest_email")} /></div>
        <div><label htmlFor="locale" className="field-label">Langue</label><select {...field("locale")}><option value="fr">Français</option><option value="en">Anglais</option></select></div>
        <div className="sm:col-span-2"><label htmlFor="admin_notes" className="field-label">Note pour vous (facultatif)</label><textarea rows={2} {...field("admin_notes")} /></div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-3 text-lg font-semibold">Paiement</legend>
        {[
          { value: "confirmed", label: "Confirmer tout de suite", hint: "Déjà payé, ou paiement à l'arrivée." },
          { value: "pending_payment", label: "Attendre le paiement", hint: `Les dates sont gardées ${expiryHours} heures.` },
        ].map((o) => (
          <label key={o.value} className="flex cursor-pointer gap-3 rounded-xs border border-ink-900/15 bg-white px-4 py-3 has-checked:border-marine-500 has-checked:ring-1 has-checked:ring-marine-500">
            <input type="radio" name="status" value={o.value} checked={v.status === o.value} onChange={set("status")} className="mt-1 size-4 accent-marine-500" />
            <span><span className="block font-medium">{o.label}</span><span className="text-ink-700">{o.hint}</span></span>
          </label>
        ))}
        {v.guest_email && (
          <label className="flex items-center gap-3 pt-1"><input type="checkbox" name="notify" checked={v.notify} onChange={(e) => setV((s) => ({ ...s, notify: e.target.checked }))} className="size-4 accent-marine-500" /> Prévenir le client par email</label>
        )}
      </fieldset>
      <SubmitButton className="w-full sm:w-auto" disabled={busy}>Enregistrer la réservation</SubmitButton>
    </ActionForm>
  );
}
