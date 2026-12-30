import { Check, CircleAlert, LogIn, LogOut, Plus } from "lucide-react";
import Link from "next/link";
import { setBookingStatusAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { PageTitle, Section, SOURCE_STYLE, SourceTag } from "@/components/admin/ui";
import { capitalize, dayMonth, plural, shortDate, timeLeft, toStays, unitInfo, type Stay } from "@/lib/admin";
import { getAdminSettings, listBookings, listCalendars } from "@/lib/data/admin";
import { getCatalog, getMedia, getOccupancy } from "@/lib/data/catalog";
import { addDays, buildRoomIndex, detectConflicts, eachNight, occupiedRooms, revenueByMonth, todayInDakar } from "@/lib/engine";
import { cn, formatDate, formatTime, formatXOF } from "@/lib/format";

export const metadata = { title: "Aujourd'hui" };

const AGENDA_DAYS = 7;
const OUTLOOK_DAYS = 14;
const STALE_MS = 3 * 3_600_000;

export default async function TodayPage() {
  const today = todayInDakar();
  const [catalog, bookings, calendars, occupancies, settings, media] = await Promise.all([
    getCatalog(),
    listBookings(),
    listCalendars(),
    getOccupancy(null, addDays(today, -1), addDays(today, 365)),
    getAdminSettings(),
    getMedia(),
  ]);
  const now = new Date().getTime();
  const index = buildRoomIndex(catalog.units, catalog.combinations);
  const conflicts = detectConflicts(occupancies.filter((o) => o.end_date > today), index);
  const brokenCalendars = calendars.filter((c) => c.is_active && (c.last_error || !c.last_synced_at || now - new Date(c.last_synced_at).getTime() > STALE_MS));
  const pending = bookings.filter((b) => b.status === "pending_payment").sort((a, b) => (a.expires_at ?? "").localeCompare(b.expires_at ?? ""));

  const stays = toStays(occupancies, bookings);
  const arrivals = (d: string) => stays.filter((s) => s.start === d);
  const departures = (d: string) => stays.filter((s) => s.end === d);
  const inHouse = stays.filter((s) => s.start < today && s.end > today);
  const agenda = eachNight(today, addDays(today, AGENDA_DAYS)).map((d) => ({ d, in: arrivals(d), out: departures(d) })).filter((x) => x.d === today || x.in.length || x.out.length);
  const [first] = agenda;
  const due = pending.reduce((s, b) => s + b.total_amount, 0);
  const night = inHouse.length + first.in.length;
  // Une couleur par sens, reprise dans toute la page : vert pour les arrivées, rouge terre pour les départs, jaune pour l'argent attendu.
  const summary = [
    { value: first.in.length, label: first.in.length > 1 ? "arrivées aujourd'hui" : "arrivée aujourd'hui", href: "/admin/calendrier", tone: "bg-atlantic-600 text-white" },
    { value: first.out.length, label: first.out.length > 1 ? "départs aujourd'hui" : "départ aujourd'hui", href: "/admin/calendrier", tone: "bg-terre-500 text-white" },
    { value: night, label: night > 1 ? "séjours cette nuit" : "séjour cette nuit", href: "/admin/reservations?vue=encours", tone: "bg-marine-500 text-white" },
    { value: due ? formatXOF(due) : 0, label: "à encaisser", href: "/admin/reservations?vue=encaisser", tone: "bg-soleil-400 text-nuit-900" },
  ];

  const outlook = eachNight(today, addDays(today, OUTLOOK_DAYS));
  const houses = catalog.properties.map((p) => {
    const rooms = catalog.units.filter((u) => u.property_id === p.id && u.kind === "room").map((u) => u.id);
    const perNight = occupiedRooms(rooms, today, addDays(today, OUTLOOK_DAYS), occupancies, index);
    const taken = [...perNight.values()].reduce((s, n) => s + n, 0);
    return { p, rooms: rooms.length, perNight, rate: rooms.length ? Math.round((taken / (rooms.length * OUTLOOK_DAYS)) * 100) : 0 };
  });

  const month = revenueByMonth(Number(today.slice(0, 4)), bookings)[Number(today.slice(5, 7)) - 1];
  const bank = settings.bank;
  const setup = [
    { done: Boolean(bank.iban || bank.rib), label: "Ajouter le RIB, pour recevoir les virements", href: "/admin/reglages" },
    { done: Boolean(settings.whatsapp), label: "Ajouter le numéro WhatsApp", href: "/admin/reglages" },
    ...catalog.properties.filter((p) => p.is_published).map((p) => ({ done: media.some((m) => m.property_id === p.id), label: `Ajouter les photos de ${p.city}`, href: `/admin/maisons?maison=${p.slug}&onglet=photos` })),
    { done: calendars.length > 0, label: "Relier Airbnb, Booking et Abritel", href: "/admin/plateformes" },
  ];
  const todo = setup.filter((s) => !s.done);

  return (
    <>
      <PageTitle
        actions={<Link href="/admin/reservations/nouvelle" className="btn-primary px-5 py-2.5"><Plus className="size-4" aria-hidden /> Ajouter une réservation</Link>}
      >
        {capitalize(formatDate(today, "fr", { weekday: "long", day: "numeric", month: "long" }))}
      </PageTitle>

      {conflicts.length > 0 && (
        <div role="alert" className="mb-6 rounded-xs bg-red-100 p-5 text-red-950">
          <p className="flex items-center gap-2 font-semibold"><CircleAlert className="size-5" aria-hidden /> {plural(conflicts.length, "double réservation", "doubles réservations")}</p>
          <ul className="mt-2 space-y-1">
            {conflicts.slice(0, 6).map(({ a, b }, i) => (
              <li key={i}>
                {unitInfo(catalog, a.unit_id).label} : {SOURCE_STYLE[a.source].label} ({dayMonth(a.start_date)} au {dayMonth(a.end_date)}) et {SOURCE_STYLE[b.source].label} ({dayMonth(b.start_date)} au {dayMonth(b.end_date)})
              </li>
            ))}
          </ul>
          <p className="mt-2">Prévenez un des deux clients, puis annulez sa réservation là où elle a été prise.</p>
        </div>
      )}
      {brokenCalendars.length > 0 && (
        <p className="mb-6 flex items-start gap-x-3 rounded-xs border border-soleil-500 bg-soleil-400/25 px-5 py-4 text-nuit-900">
          <CircleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
          <span>{plural(brokenCalendars.length, "calendrier")} Airbnb, Booking ou Abritel {brokenCalendars.length > 1 ? "ne sont plus à jour" : "n'est plus à jour"}.{" "}
          <Link href="/admin/plateformes" className="font-semibold underline">Voir le problème</Link></span>
        </p>
      )}

      <ul className="mb-10 grid grid-cols-2 lg:grid-cols-4">
        {summary.map((s) => (
          <li key={s.label} className="contents">
            <Link href={s.href} className={cn("flex flex-col justify-end px-5 py-5 hover:underline focus-visible:-outline-offset-4 focus-visible:outline-current", s.tone)}>
              <span className="text-2xl leading-tight font-semibold tabular-nums sm:text-3xl">{s.value}</span>
              <span>{s.label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="grid gap-10 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-10">
          {pending.length > 0 && (
            <Section title="À encaisser" aside={plural(pending.length, "paiement attendu", "paiements attendus")}>
              <ul className="card divide-y divide-ink-900/10">
                {pending.map((b) => {
                  const left = timeLeft(b.expires_at, now);
                  return (
                    <li key={b.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4 sm:flex-nowrap">
                      <Link href={`/admin/reservations/${b.id}`} className="group min-w-0">
                        <span className="font-semibold group-hover:underline">{b.guest_name}</span>
                        <span className="block text-ink-700">{unitInfo(catalog, b.unit_id).label}, du {dayMonth(b.check_in)} au {dayMonth(b.check_out)}</span>
                        <span className={cn("block text-sm", b.expires_at && new Date(b.expires_at).getTime() - now > 12 * 3_600_000 ? "text-ink-500" : "font-medium text-terre-500")}>{left ? `Expire dans ${left}` : "Délai de paiement dépassé"}</span>
                      </Link>
                      <div className="flex shrink-0 items-center gap-4">
                        <span className="text-lg font-semibold tabular-nums">{formatXOF(b.total_amount)}</span>
                        <ActionForm action={setBookingStatusAction}>
                          <input type="hidden" name="id" value={b.id} />
                          <input type="hidden" name="status" value="confirmed" />
                          <SubmitButton confirm={`Confirmer que les ${formatXOF(b.total_amount)} de ${b.guest_name} sont bien arrivés ?${b.guest_email ? " Le client recevra un email de confirmation." : ""}`}>
                            <Check className="size-4" aria-hidden /> Paiement reçu
                          </SubmitButton>
                        </ActionForm>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Section>
          )}

          <Section title="Arrivées et départs" aside={<Link href="/admin/calendrier" className="underline">Ouvrir le calendrier</Link>}>
            <div className="card divide-y divide-ink-900/10">
              {agenda.map(({ d, in: ins, out }) => (
                <div key={d} className="grid gap-x-6 gap-y-2 px-5 py-4 sm:grid-cols-[8rem_1fr]">
                  <h3 className="font-sans text-base font-semibold tracking-normal text-ink-900">{d === today ? "Aujourd'hui" : d === addDays(today, 1) ? "Demain" : capitalize(shortDate(d))}</h3>
                  <ul className="space-y-3">
                    {out.map((s) => <Move key={`o${s.key}`} stay={s} kind="out" where={unitInfo(catalog, s.unit_id).label} time={unitInfo(catalog, s.unit_id).property?.check_out_until ?? null} />)}
                    {ins.map((s) => <Move key={`i${s.key}`} stay={s} kind="in" where={unitInfo(catalog, s.unit_id).label} time={unitInfo(catalog, s.unit_id).property?.check_in_from ?? null} />)}
                    {!ins.length && !out.length && <li className="text-ink-500">Rien de prévu.</li>}
                  </ul>
                </div>
              ))}
            </div>
          </Section>
        </div>

        <div className="grid content-start gap-10 sm:grid-cols-2 xl:grid-cols-1">
          {todo.length > 0 && (
            <Section title="À compléter" aside={`${setup.length - todo.length} sur ${setup.length}`} className="sm:col-span-2 xl:col-span-1">
              <ul className="card divide-y divide-ink-900/10">
                {todo.map((s) => (
                  <li key={s.label}><Link href={s.href} className="flex items-center gap-3 px-5 py-3 hover:bg-lin-50"><span className="size-4 shrink-0 rounded-full border-2 border-ink-900/30" aria-hidden /> {s.label}</Link></li>
                ))}
              </ul>
            </Section>
          )}
          <Section title="Sur place cette nuit">
            {inHouse.length || first.in.length ? (
              <ul className="space-y-3">
                {[...inHouse, ...first.in].map((s) => (
                  <li key={s.key}><StayName stay={s} /><span className="block text-ink-700">{unitInfo(catalog, s.unit_id).label}, jusqu&apos;au {dayMonth(s.end)}</span></li>
                ))}
              </ul>
            ) : <p className="text-ink-700">Les deux maisons sont vides.</p>}
          </Section>
          <Section title="14 prochaines nuits">
            <div className="space-y-5">
              {houses.map(({ p, rooms, perNight, rate }) => (
                <div key={p.id}>
                  <p className="flex items-baseline justify-between"><span>{p.city}</span><span className="text-ink-700 tabular-nums">{rate} % occupé</span></p>
                  <div className="mt-2 grid grid-cols-14 gap-0.5" role="img" aria-label={`${p.city} : ${rate} % des chambres occupées sur 14 nuits`}>
                    {outlook.map((d) => {
                      const n = perNight.get(d) ?? 0;
                      return (
                        <span key={d} title={`${shortDate(d)} : ${plural(n, "chambre occupée", "chambres occupées")} sur ${rooms}`} className="flex h-10 items-end bg-lin-200">
                          <span className="w-full bg-marine-500" style={{ height: `${(n / Math.max(1, rooms)) * 100}%` }} />
                        </span>
                      );
                    })}
                  </div>
                </div>
              ))}
              <p className="flex justify-between text-sm text-ink-500"><span>{dayMonth(today)}</span><span>{dayMonth(outlook[outlook.length - 1])}</span></p>
            </div>
          </Section>
          <Section title={capitalize(formatDate(today, "fr", { month: "long", year: "numeric" }))} aside={<Link href="/admin/revenus" className="underline">Revenus</Link>}>
            <p className="text-3xl font-semibold tabular-nums">{formatXOF(month.amount)}</p>
            <p className="mt-1 text-ink-700">{month.bookings ? `${plural(month.bookings, "réservation")} du site, ${plural(month.nights, "nuit")}` : "Aucune réservation confirmée sur le site ce mois-ci."}</p>
          </Section>
        </div>
      </div>
    </>
  );
}

function StayName({ stay }: { stay: Stay }) {
  return stay.booking ? (
    <Link href={`/admin/reservations/${stay.booking.id}`} className="font-semibold hover:underline">{stay.booking.guest_name}</Link>
  ) : (
    <span className="font-semibold">Client {SOURCE_STYLE[stay.source].label}</span>
  );
}

function Move({ stay, kind, where, time }: { stay: Stay; kind: "in" | "out"; where: string; time: string | null }) {
  const Icon = kind === "in" ? LogIn : LogOut;
  return (
    <li className="flex gap-3">
      <Icon className={cn("mt-0.5 size-5 shrink-0", kind === "in" ? "text-atlantic-500" : "text-terre-500")} strokeWidth={1.75} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-3"><StayName stay={stay} /> <SourceTag source={stay.source} /></p>
        <p className="text-ink-700">
          {kind === "in" ? "Arrivée" : "Départ"}, {where}
          {time && (kind === "in" ? `, dès ${formatTime(time)}` : `, avant ${formatTime(time)}`)}
          {kind === "in" && stay.booking && `, ${plural(stay.booking.guests, "personne")}`}
        </p>
      </div>
    </li>
  );
}
