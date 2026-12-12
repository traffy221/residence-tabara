import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { Empty, PageTitle, SOURCE_STYLE, SourceTag, StatusBadge, Tabs } from "@/components/admin/ui";
import { dayMonth, plural, shortDate, timeLeft, toStays, unitInfo } from "@/lib/admin";
import { listBookings } from "@/lib/data/admin";
import { getCatalog, getOccupancy } from "@/lib/data/catalog";
import { addDays, diffDays, todayInDakar, type OccupancySource } from "@/lib/engine";
import { formatXOF } from "@/lib/format";
import type { Booking } from "@/lib/types";

export const metadata = { title: "Réservations" };

const VIEWS = { encaisser: "À encaisser", avenir: "À venir", encours: "En cours", passees: "Passées", annulees: "Annulées et expirées" } as const;
type View = keyof typeof VIEWS;

interface Row {
  key: string;
  source: OccupancySource;
  unit_id: string;
  start: string;
  end: string;
  booking?: Booking;
}

const fromBooking = (b: Booking): Row => ({ key: b.id, source: "booking", unit_id: b.unit_id, start: b.check_in, end: b.check_out, booking: b });

export default async function ReservationsPage({ searchParams }: PageProps<"/admin/reservations">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const today = todayInDakar();
  const [catalog, bookings, occupancies] = await Promise.all([getCatalog(), listBookings(), getOccupancy(null, today, addDays(today, 365))]);
  const platform: Row[] = toStays(occupancies, []).filter((s) => s.source !== "booking");
  const confirmed = bookings.filter((b) => b.status === "confirmed").map(fromBooking);
  const byStart = (a: Row, b: Row) => a.start.localeCompare(b.start);

  const rows: Record<View, Row[]> = {
    encaisser: bookings.filter((b) => b.status === "pending_payment").sort((a, b) => (a.expires_at ?? "").localeCompare(b.expires_at ?? "")).map(fromBooking),
    avenir: [...confirmed, ...platform].filter((r) => r.start > today).sort(byStart),
    encours: [...confirmed, ...platform].filter((r) => r.start <= today && r.end >= today).sort((a, b) => a.end.localeCompare(b.end)),
    passees: confirmed.filter((r) => r.end < today).sort((a, b) => byStart(b, a)),
    annulees: bookings.filter((b) => b.status === "cancelled" || b.status === "expired").map(fromBooking),
  };
  const view: View = typeof sp.vue === "string" && sp.vue in VIEWS ? (sp.vue as View) : rows.encaisser.length ? "encaisser" : "avenir";
  const needle = q.toLowerCase();
  const digits = q.replace(/\D/g, "");
  const list = q
    ? bookings.filter((b) => [b.reference, b.guest_name, b.guest_email].some((v) => v.toLowerCase().includes(needle)) || (digits.length > 3 && b.guest_phone.replace(/\D/g, "").includes(digits))).map(fromBooking)
    : rows[view];

  return (
    <>
      <PageTitle actions={<Link href="/admin/reservations/nouvelle" className="btn-primary px-5 py-2.5"><Plus className="size-4" aria-hidden /> Ajouter une réservation</Link>}>Réservations</PageTitle>

      <form role="search" className="relative mb-4 max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-ink-500" aria-hidden />
        <input name="q" type="search" defaultValue={q} placeholder="Nom, téléphone, email ou référence" aria-label="Chercher une réservation" className="field pl-11" />
      </form>

      {q ? (
        <p className="mb-4">{list.length ? plural(list.length, "résultat") : "Aucun résultat"} pour « {q} ». <Link href="/admin/reservations" className="font-medium underline">Tout afficher</Link></p>
      ) : (
        <Tabs label="Filtrer les réservations" items={(Object.keys(VIEWS) as View[]).map((v) => ({ href: `/admin/reservations?vue=${v}`, label: VIEWS[v], active: v === view, count: rows[v].length }))} />
      )}

      {list.length > 0 ? (
        <ul className="card divide-y divide-ink-900/10">
          {list.map((r) => {
            const b = r.booking;
            const content = (
              <>
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{b ? b.guest_name : `Client ${SOURCE_STYLE[r.source].label}`}</span>
                  <span className="block text-sm text-ink-500">{b ? b.reference : `Nom et montant sur ${SOURCE_STYLE[r.source].label}`}</span>
                </span>
                <span className="text-right sm:order-last">
                  {b ? <span className="block font-semibold tabular-nums">{formatXOF(b.total_amount)}</span> : <SourceTag source={r.source} />}
                  {b && (q || view === "annulees") && <StatusBadge status={b.status} />}
                  {b?.status === "pending_payment" && <span className="block text-sm text-terre-500">{timeLeft(b.expires_at) ? `Expire dans ${timeLeft(b.expires_at)}` : "Délai dépassé"}</span>}
                </span>
                <span className="col-span-2 text-ink-700 sm:col-span-1">
                  <span className="text-ink-900">{shortDate(r.start)} au {dayMonth(r.end)}</span>
                  <span className="block">{unitInfo(catalog, r.unit_id).label}</span>
                </span>
                <span className="hidden text-ink-700 lg:block">{plural(diffDays(r.start, r.end), "nuit")}{b && <span className="block">{plural(b.guests, "personne")}</span>}</span>
              </>
            );
            const cls = "grid grid-cols-[1fr_auto] items-start gap-x-6 gap-y-1 px-5 py-4 sm:grid-cols-[1.1fr_1.5fr_auto] lg:grid-cols-[1.1fr_1.5fr_0.6fr_9rem]";
            return <li key={r.key}>{b ? <Link href={`/admin/reservations/${b.id}`} className={`${cls} hover:bg-lin-50`}>{content}</Link> : <div className={cls}>{content}</div>}</li>;
          })}
        </ul>
      ) : (
        !q && <Empty>{{ encaisser: "Aucun paiement attendu.", avenir: "Aucun séjour à venir.", encours: "Personne sur place en ce moment.", passees: "Les séjours terminés apparaîtront ici.", annulees: "Aucune réservation annulée." }[view]}</Empty>
      )}
    </>
  );
}
