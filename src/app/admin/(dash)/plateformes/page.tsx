import { ChevronDown, RefreshCw } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Field, PageTitle, Section, SOURCE_STYLE } from "@/components/admin/ui";
import { CopyButton } from "@/components/booking/CopyButton";
import { timeAgo } from "@/lib/admin";
import { listCalendars } from "@/lib/data/admin";
import { getCatalog } from "@/lib/data/catalog";
import { env } from "@/lib/env";
import { cn, t } from "@/lib/format";
import type { CalendarSource, ExternalCalendar } from "@/lib/types";
import { createCalendarAction, deleteCalendarAction, syncNowAction, toggleCalendarAction } from "../../actions";

export const metadata = { title: "Airbnb, Booking, Abritel" };

const PLATFORMS: { value: CalendarSource; label: string; dot: string }[] = [
  { value: "airbnb", label: "Airbnb", dot: SOURCE_STYLE.airbnb.className },
  { value: "booking", label: "Booking", dot: SOURCE_STYLE.booking_com.className },
  { value: "abritel", label: "Abritel", dot: SOURCE_STYLE.abritel.className },
];

function status(c?: ExternalCalendar): { text: string; tone: string } {
  if (!c) return { text: "Non relié", tone: "text-ink-500" };
  if (!c.is_active) return { text: "En pause", tone: "text-ink-500" };
  if (c.last_error) return { text: "Lien en erreur", tone: "font-medium text-red-700" };
  if (!c.last_synced_at) return { text: "Relié, en attente", tone: "text-ink-700" };
  return { text: `À jour, ${timeAgo(c.last_synced_at)}`, tone: "text-atlantic-700" };
}

export default async function PlatformsPage() {
  const [calendars, catalog] = await Promise.all([listCalendars(), getCatalog()]);
  return (
    <>
      <PageTitle
        intro="Les dates réservées d'un côté se ferment de l'autre. Aucun mot de passe : seulement des liens de calendrier."
        actions={
          calendars.length > 0 && (
            <ActionForm action={syncNowAction}>
              <SubmitButton><RefreshCw className="size-4" aria-hidden /> Mettre à jour maintenant</SubmitButton>
            </ActionForm>
          )
        }
      >
        Airbnb, Booking, Abritel
      </PageTitle>
      <div className="space-y-10">
        {catalog.properties.map((p) => (
          <Section key={p.id} title={p.city}>
            <div className="card divide-y divide-ink-900/10">
              {catalog.units.filter((u) => u.property_id === p.id && u.is_active).map((u) => (
                <div key={u.id} className="grid gap-x-6 px-5 py-4 md:grid-cols-[13rem_1fr]">
                  <h3 className="py-2 font-sans text-base font-semibold tracking-normal text-ink-900">{t(u.name, "fr")}</h3>
                  <div className="min-w-0 divide-y divide-ink-900/10">
                    {PLATFORMS.map((pf) => {
                      const links = calendars.filter((c) => c.unit_id === u.id && c.source === pf.value);
                      const s = status(links.find((c) => c.last_error) ?? links[0]);
                      const ours = `${env.siteUrl}/api/ical/${u.ical_token}.ics?for=${pf.value}`;
                      return (
                        <details key={pf.value} className="group">
                          <summary className="flex cursor-pointer list-none items-center gap-3 py-2.5 [&::-webkit-details-marker]:hidden">
                            <span className={cn("size-2.5 rounded-full", links.length ? pf.dot : "bg-lin-300")} aria-hidden />
                            <span className="w-20">{pf.label}</span>
                            <span className={cn("flex-1", s.tone)}>{s.text}</span>
                            <ChevronDown className="size-5 text-ink-500 group-open:rotate-180" strokeWidth={1.6} aria-hidden />
                          </summary>
                          <div className="space-y-6 pt-2 pb-5">
                            <div>
                              <p className="font-medium">1. Recevoir les dates de {pf.label}</p>
                              <p className="mb-3 text-ink-700">Dans {pf.label}, ouvrez le calendrier de l&apos;annonce, choisissez « Exporter », puis collez le lien ici.</p>
                              {links.map((c) => (
                                <div key={c.id} className="mb-3 bg-lin-100 px-4 py-3">
                                  <p className="truncate text-sm" title={c.url}>{c.url}</p>
                                  {c.last_error && <p className="mt-1 text-sm text-red-700">{c.last_error}</p>}
                                  <div className="mt-2 flex gap-5 text-sm">
                                    <form action={toggleCalendarAction}>
                                      <input type="hidden" name="id" value={c.id} />
                                      <input type="hidden" name="active" value={String(!c.is_active)} />
                                      <button className="py-1 underline">{c.is_active ? "Mettre en pause" : "Reprendre"}</button>
                                    </form>
                                    <form action={deleteCalendarAction}>
                                      <input type="hidden" name="id" value={c.id} />
                                      <button className="py-1 text-red-700 underline">Retirer ce lien</button>
                                    </form>
                                  </div>
                                </div>
                              ))}
                              {!links.length && (
                                <ActionForm action={createCalendarAction} className="flex flex-wrap items-end gap-2">
                                  <input type="hidden" name="unit_id" value={u.id} />
                                  <input type="hidden" name="source" value={pf.value} />
                                  <Field label={`Lien du calendrier ${pf.label}`} id={`url-${u.id}-${pf.value}`} name="url" type="url" required pattern="https://.*" placeholder="https://" className="min-w-56 flex-1" />
                                  <SubmitButton className="py-3">Relier</SubmitButton>
                                </ActionForm>
                              )}
                            </div>
                            <div>
                              <p className="font-medium">2. Envoyer vos dates à {pf.label}</p>
                              <p className="mb-3 text-ink-700">Copiez ce lien, puis collez-le dans {pf.label}, à « Importer un calendrier ».</p>
                              <div className="flex items-center gap-2 bg-lin-100 py-1.5 pr-2 pl-4">
                                <code className="min-w-0 flex-1 truncate text-sm">{ours}</code>
                                <CopyButton value={ours} label={`Copier le lien pour ${pf.label}`} />
                              </div>
                            </div>
                          </div>
                        </details>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </Section>
        ))}
      </div>
      <p className="mt-6 max-w-2xl text-ink-700">
        La mise à jour est automatique, toutes les 30 minutes. Entre deux mises à jour, une double réservation reste possible : elle est alors signalée sur la page Aujourd&apos;hui.
      </p>
    </>
  );
}
