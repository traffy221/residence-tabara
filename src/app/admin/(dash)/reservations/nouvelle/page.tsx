import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { NewBookingForm } from "@/components/admin/NewBookingForm";
import { PageTitle } from "@/components/admin/ui";
import { unitInfo } from "@/lib/admin";
import { requireAdmin } from "@/lib/data/admin";
import { getCatalog, getOccupancy, getPendingExpiryHours } from "@/lib/data/catalog";
import { addDays, conflictingUnitIds, buildRoomIndex, isISODate, todayInDakar } from "@/lib/engine";

export const metadata = { title: "Ajouter une réservation" };

export default async function NewBookingPage({ searchParams }: PageProps<"/admin/reservations/nouvelle">) {
  await requireAdmin();
  const sp = await searchParams;
  const today = todayInDakar();
  const [catalog, occupancies, expiryHours] = await Promise.all([getCatalog(), getOccupancy(null, today, addDays(today, 730)), getPendingExpiryHours()]);
  const index = buildRoomIndex(catalog.units, catalog.combinations);
  const units = catalog.units
    .filter((u) => u.is_active)
    .map((u) => {
      const conflicts = conflictingUnitIds(u.id, index);
      const { name, property } = unitInfo(catalog, u.id);
      return { id: u.id, name, house: property?.city ?? "", max: u.max_guests, busy: occupancies.filter((o) => conflicts.has(o.unit_id)).map((o) => [o.start_date, o.end_date] as [string, string]) };
    });
  const date = (v: unknown) => (isISODate(v) && v >= today ? v : "");
  return (
    <>
      <Link href="/admin/reservations" className="mb-4 inline-flex items-center gap-1.5 text-ink-700 hover:text-ink-900"><ArrowLeft className="size-4" aria-hidden /> Réservations</Link>
      <PageTitle intro="Pour un client qui réserve par téléphone, WhatsApp ou sur place. Les dates se ferment sur le site et sur les plateformes reliées.">Ajouter une réservation</PageTitle>
      <NewBookingForm units={units} rates={catalog.rates} today={today} expiryHours={expiryHours} initial={{ unit: units.find((u) => u.id === sp.unit)?.id ?? "", from: date(sp.from), to: date(sp.to) }} />
    </>
  );
}
