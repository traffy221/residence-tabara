import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { CalendarBoard, type BoardBar, type BoardHouse } from "@/components/admin/CalendarBoard";
import { PageTitle, SOURCE_STYLE, SourceTag } from "@/components/admin/ui";
import { dayMonth, unitInfo } from "@/lib/admin";
import { listBookings } from "@/lib/data/admin";
import { getCatalog, getOccupancy } from "@/lib/data/catalog";
import { addDays, buildRoomIndex, isISODate, isStay, todayInDakar } from "@/lib/engine";
import { formatXOF, t } from "@/lib/format";

export const metadata = { title: "Calendrier" };

const DAYS = 30;
const LEGEND = ["booking", "pending", "airbnb", "booking_com", "abritel", "block"] as const;

export default async function CalendarPage({ searchParams }: PageProps<"/admin/calendrier">) {
  const sp = await searchParams;
  const today = todayInDakar();
  const month = typeof sp.mois === "string" && isISODate(`${sp.mois}-01`) ? `${sp.mois}-01` : null;
  const from = typeof sp.du === "string" && isISODate(sp.du) ? sp.du : (month ?? addDays(today, -1));
  const [catalog, bookings, occupancies] = await Promise.all([
    getCatalog(),
    listBookings({ from: addDays(from, -1) }),
    getOccupancy(null, addDays(from, -1), addDays(from, DAYS)),
  ]);
  const index = buildRoomIndex(catalog.units, catalog.combinations);
  const byId = new Map(bookings.map((b) => [b.id, b]));

  const houses: BoardHouse[] = catalog.properties.map((p) => {
    const units = catalog.units.filter((u) => u.property_id === p.id);
    return {
      id: p.id,
      name: p.city,
      rooms: units.filter((u) => u.kind === "room").map((room) => ({
        id: room.id,
        name: t(room.name, "fr"),
        options: units
          .filter((u) => index.get(u.id)?.has(room.id))
          .sort((a, b) => Number(a.kind !== "room") - Number(b.kind !== "room"))
          .map((u) => ({ id: u.id, name: t(u.name, "fr"), bookable: u.is_active })),
      })),
    };
  });

  const bars: BoardBar[] = occupancies.flatMap((o) => {
    const b = o.source === "booking" ? byId.get(o.ref_id ?? "") : undefined;
    const { name } = unitInfo(catalog, o.unit_id);
    const dates = `du ${dayMonth(o.start_date)} au ${dayMonth(o.end_date)}`;
    const closed = !isStay(o) && o.source !== "block";
    const style = SOURCE_STYLE[closed ? "block" : b?.status === "pending_payment" ? "pending" : o.source];
    const label = b ? b.guest_name : o.source === "block" ? (o.label || "Bloqué") : closed ? "Fermé sur Airbnb" : SOURCE_STYLE[o.source].label;
    const detail = b
      ? `${name}, ${dates}, ${formatXOF(b.total_amount)}${b.status === "pending_payment" ? ", paiement attendu" : ""}`
      : o.source === "block" ? `${name}, ${dates}` : `${name}, ${dates}. Le nom du client et le montant sont sur ${SOURCE_STYLE[o.source].label}.`;
    return [...(index.get(o.unit_id) ?? [])].map((roomId) => ({
      key: `${o.source}-${o.ref_id}|${roomId}`,
      roomId,
      start: o.start_date,
      end: o.end_date,
      label,
      detail,
      className: style.className,
      href: b && `/admin/reservations/${b.id}`,
      blockId: o.source === "block" ? o.ref_id : undefined,
    }));
  });

  const nav = "grid size-11 place-items-center rounded-xs border border-ink-900/20 bg-white hover:border-ink-900";
  return (
    <>
      <PageTitle
        intro="Touchez une nuit libre pour bloquer des dates ou ajouter une réservation."
        actions={<Link href="/admin/reservations/nouvelle" className="btn-primary px-5 py-2.5"><Plus className="size-4" aria-hidden /> Ajouter une réservation</Link>}
      >
        Calendrier
      </PageTitle>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link href={`/admin/calendrier?du=${addDays(from, -14)}`} className={nav} aria-label="2 semaines plus tôt"><ChevronLeft className="size-5" aria-hidden /></Link>
        <Link href={`/admin/calendrier?du=${addDays(from, 14)}`} className={nav} aria-label="2 semaines plus tard"><ChevronRight className="size-5" aria-hidden /></Link>
        <Link href="/admin/calendrier" className="btn-secondary h-11 bg-white px-4 py-0">Aujourd&apos;hui</Link>
        <form className="flex gap-2 sm:ml-auto">
          <label htmlFor="mois" className="sr-only">Aller au mois</label>
          <select id="mois" name="mois" defaultValue={from.slice(0, 7)} className="field h-11 w-auto py-0">
            {Array.from({ length: 19 }, (_, i) => new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1 + i - 6, 1)).toISOString().slice(0, 7)).map((m) => (
              <option key={m} value={m}>{new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${m}-01T12:00:00Z`))}</option>
            ))}
          </select>
          <button className="btn-secondary h-11 bg-white px-4 py-0">Afficher</button>
        </form>
      </div>
      <CalendarBoard key={from} houses={houses} bars={bars} from={from} days={DAYS} today={today} />
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">{LEGEND.map((s) => <li key={s}><SourceTag source={s} /></li>)}</ul>
    </>
  );
}
