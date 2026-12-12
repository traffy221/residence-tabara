import { ChevronDown, Plus } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Field, PageTitle, Section } from "@/components/admin/ui";
import { UnitSelect } from "@/components/admin/UnitSelect";
import { dayMonth, plural } from "@/lib/admin";
import { requireAdmin } from "@/lib/data/admin";
import { getCatalog } from "@/lib/data/catalog";
import { addDays, isISODate, quote, todayInDakar } from "@/lib/engine";
import { formatXOF, t } from "@/lib/format";
import type { Rate } from "@/lib/types";
import { deleteRateAction, saveRateAction } from "../../actions";

export const metadata = { title: "Tarifs" };

const PERIODS = { night: "nuit", week: "semaine", month: "mois" } as const;

/** « dès 3 nuits, du 1 juil. au 31 août » */
function conditions(r: Rate): string {
  return [
    r.max_nights ? `de ${r.min_nights} à ${r.max_nights} nuits` : r.min_nights > 1 ? `dès ${r.min_nights} nuits` : "toute durée",
    r.valid_from && r.valid_to
      ? `du ${dayMonth(r.valid_from)} au ${dayMonth(r.valid_to)}`
      : r.valid_from
        ? `à partir du ${dayMonth(r.valid_from)}`
        : r.valid_to
          ? `jusqu'au ${dayMonth(r.valid_to)}`
          : "",
    r.is_active ? "" : "désactivé",
  ].filter(Boolean).join(", ");
}

function RateForm({ unitId, rate }: { unitId: string; rate?: Rate }) {
  const id = (k: string) => `${k}-${rate?.id ?? `nouveau-${unitId}`}`;
  return (
    <ActionForm action={saveRateAction} resetOnSuccess={!rate} className="grid grid-cols-2 gap-4">
      {rate && <input type="hidden" name="id" value={rate.id} />}
      <input type="hidden" name="unit_id" value={unitId} />
      <Field label="Prix (FCFA)" id={id("amount")} name="amount" type="number" inputMode="numeric" min={1} required defaultValue={rate?.amount} />
      <div>
        <label htmlFor={id("period")} className="field-label">Par</label>
        <select id={id("period")} name="period" defaultValue={rate?.period ?? "night"} className="field">
          {Object.entries(PERIODS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <Field label="À partir de (nuits)" id={id("min")} name="min_nights" type="number" inputMode="numeric" min={1} required defaultValue={rate?.min_nights ?? 1} />
      <Field label="Jusqu'à (nuits)" id={id("max")} name="max_nights" type="number" inputMode="numeric" min={1} placeholder="Sans limite" defaultValue={rate?.max_nights} />
      <details className="col-span-2" open={Boolean(rate?.valid_from || rate?.valid_to || rate?.priority)}>
        <summary className="cursor-pointer py-1 text-marine-500 underline">Prix pour une saison</summary>
        <div className="mt-3 grid grid-cols-2 gap-4">
          <Field label="Du" id={id("from")} name="valid_from" type="date" defaultValue={rate?.valid_from} />
          <Field label="Au (inclus)" id={id("to")} name="valid_to" type="date" defaultValue={rate?.valid_to} />
          <Field label="Nom (pour vous)" id={id("label")} name="label" maxLength={80} placeholder="Haute saison" defaultValue={rate?.label} className="col-span-2" />
          <Field label="Priorité" id={id("priority")} name="priority" type="number" defaultValue={rate?.priority ?? 0} hint="Mettez 10 pour que ce prix passe avant le prix normal." className="col-span-2" />
        </div>
      </details>
      <div className="col-span-2 flex flex-wrap items-center justify-between gap-4">
        <label className="flex items-center gap-3">
          <input type="checkbox" name="is_active" defaultChecked={rate?.is_active ?? true} className="size-4 accent-marine-500" /> Utiliser ce prix
        </label>
        <SubmitButton>{rate ? "Enregistrer" : "Ajouter ce prix"}</SubmitButton>
      </div>
    </ActionForm>
  );
}

const summaryReset = "cursor-pointer list-none [&::-webkit-details-marker]:hidden";

export default async function RatesPage({ searchParams }: PageProps<"/admin/tarifs">) {
  await requireAdmin();
  const sp = await searchParams;
  const catalog = await getCatalog();
  const today = todayInDakar();
  const unit = typeof sp.unit === "string" ? sp.unit : "";
  const from = isISODate(sp.from) ? sp.from : "";
  const to = isISODate(sp.to) ? sp.to : "";
  const sim = unit && from && to ? quote(unit, from, to, catalog.rates) : null;

  return (
    <>
      <PageTitle intro="Touchez un prix pour le changer. Le site est mis à jour tout de suite.">Tarifs</PageTitle>
      <div className="grid gap-10 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-10">
          {catalog.properties.map((p) => (
            <Section key={p.id} title={p.city}>
              <div className="card divide-y divide-ink-900/10">
                {catalog.units.filter((u) => u.property_id === p.id).map((u) => {
                  const rates = catalog.rates.filter((r) => r.unit_id === u.id).sort((a, b) => a.min_nights - b.min_nights || a.priority - b.priority);
                  return (
                    <div key={u.id} className="grid gap-x-6 px-5 py-4 sm:grid-cols-[13rem_1fr]">
                      <h3 className="py-2 font-sans text-base font-semibold tracking-normal text-ink-900">
                        {t(u.name, "fr")}
                        {!u.is_active && <span className="block font-normal text-ink-500">Fermée sur le site</span>}
                      </h3>
                      <div className="min-w-0">
                        {rates.map((r) => (
                          <details key={r.id} className="group border-b border-ink-900/10 last:border-b-0">
                            <summary className={`${summaryReset} flex items-center justify-between gap-4 py-2`}>
                              <span className={r.is_active ? "" : "text-ink-500"}>
                                <span className="text-lg font-semibold tabular-nums">{formatXOF(r.amount)}</span> / {PERIODS[r.period]}
                                <span className="block text-ink-700 sm:ml-3 sm:inline">{conditions(r)}</span>
                              </span>
                              <ChevronDown className="size-5 shrink-0 text-ink-500 group-open:rotate-180" strokeWidth={1.6} aria-hidden />
                            </summary>
                            <div className="pt-3 pb-5">
                              <RateForm unitId={u.id} rate={r} />
                              <form action={deleteRateAction} className="mt-3">
                                <input type="hidden" name="id" value={r.id} />
                                <SubmitButton variant="danger" confirm="Supprimer ce prix ?">Supprimer ce prix</SubmitButton>
                              </form>
                            </div>
                          </details>
                        ))}
                        {!rates.length && <p className="py-2 text-terre-500">Aucun prix : personne ne peut la réserver sur le site.</p>}
                        <details>
                          <summary className={`${summaryReset} flex items-center gap-1.5 py-2 text-marine-500 hover:underline`}><Plus className="size-4" aria-hidden /> Ajouter un prix</summary>
                          <div className="pt-3 pb-4"><RateForm unitId={u.id} /></div>
                        </details>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Section>
          ))}
        </div>

        <aside className="space-y-6 xl:sticky xl:top-12 xl:self-start">
          <Section title="Vérifier un prix">
            <form className="card space-y-4 p-5">
              <div>
                <label htmlFor="sim-unit" className="field-label">Chambre ou formule</label>
                <UnitSelect catalog={catalog} name="unit" id="sim-unit" defaultValue={unit || undefined} includeInactive />
              </div>
              <Field label="Arrivée" id="sim-from" name="from" type="date" required defaultValue={from || today} />
              <Field label="Départ" id="sim-to" name="to" type="date" required defaultValue={to || addDays(today, 3)} />
              <button className="btn-secondary w-full px-5 py-2.5">Calculer</button>
              {sim && (
                <div role="status" className="border-t border-ink-900/10 pt-4">
                  {sim.ok ? (
                    <>
                      <p className="text-2xl font-semibold tabular-nums">{formatXOF(sim.total)}</p>
                      <p className="text-ink-700">{plural(sim.nights, "nuit")} : {sim.lines.map((l) => `${l.nights} × ${formatXOF(l.amount)} / ${PERIODS[l.period]}`).join(", ")}</p>
                    </>
                  ) : (
                    <p className="text-terre-500">{sim.reason === "NO_RATE" ? "Aucun prix pour cette durée ou ces dates." : "Le départ doit être après l'arrivée."}</p>
                  )}
                </div>
              )}
            </form>
          </Section>
          <p className="text-ink-700">Quand plusieurs prix conviennent, le site prend celui prévu pour les séjours les plus longs. Un prix à la semaine ou au mois est réparti par nuit.</p>
        </aside>
      </div>
    </>
  );
}
