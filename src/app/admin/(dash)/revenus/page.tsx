import { RevenueChart } from "@/components/admin/RevenueChart";
import { Empty, PageTitle, Section, Tabs } from "@/components/admin/ui";
import { capitalize } from "@/lib/admin";
import { listBookings } from "@/lib/data/admin";
import { getCatalog } from "@/lib/data/catalog";
import { revenueByMonth, todayInDakar, type MonthRevenue } from "@/lib/engine";
import { formatDate, formatXOF } from "@/lib/format";

export const metadata = { title: "Revenus" };

const total = (months: MonthRevenue[]) =>
  months.reduce((s, m) => ({ amount: s.amount + m.amount, nights: s.nights + m.nights, bookings: s.bookings + m.bookings }), { amount: 0, nights: 0, bookings: 0 });

export default async function RevenuePage({ searchParams }: PageProps<"/admin/revenus">) {
  const sp = await searchParams;
  const today = todayInDakar();
  const thisYear = Number(today.slice(0, 4));
  const [catalog, bookings] = await Promise.all([getCatalog(), listBookings({ status: "confirmed" })]);
  const years = [...new Set([thisYear, ...bookings.map((b) => Number(b.check_in.slice(0, 4)))])].sort();
  const year = years.find((y) => String(y) === sp.annee) ?? thisYear;
  const months = revenueByMonth(year, bookings);
  const sum = total(months);
  const houses = catalog.properties.map((p) => ({ p, months: revenueByMonth(year, bookings.filter((b) => b.property_id === p.id)) }));
  const filled = months.filter((m) => m.bookings);
  const thisMonth = months[Number(today.slice(5, 7)) - 1];

  return (
    <>
      <PageTitle intro="Réservations confirmées du site et celles que vous ajoutez, au mois d'arrivée. Airbnb, Booking et Abritel ne transmettent pas leurs montants.">Revenus</PageTitle>
      {years.length > 1 && <Tabs label="Année" items={years.map((y) => ({ href: `/admin/revenus?annee=${y}`, label: String(y), active: y === year }))} />}
      <dl className="mb-8 grid grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-4 [&_dd]:text-2xl [&_dd]:font-semibold [&_dd]:tabular-nums [&_dt]:text-ink-700">
        <div><dt>Total {year}</dt><dd>{formatXOF(sum.amount)}</dd></div>
        <div><dt>Réservations</dt><dd>{sum.bookings}</dd></div>
        <div><dt>Nuits vendues</dt><dd>{sum.nights}</dd></div>
        <div><dt>Prix moyen par nuit</dt><dd>{sum.nights ? formatXOF(Math.round(sum.amount / sum.nights)) : "—"}</dd></div>
      </dl>
      {filled.length ? (
        <>
          <RevenueChart key={year} months={months} current={year === thisYear && thisMonth.amount ? thisMonth.month : null} />
          <Section title="Par maison" className="mt-10">
            <div className="card overflow-x-auto">
              <table className="w-full text-left tabular-nums [&_td]:px-5 [&_td]:py-3 [&_th]:px-5 [&_th]:py-3">
                <thead className="border-b border-ink-900/15 text-sm text-ink-700">
                  <tr>
                    <th className="font-medium">Mois</th>
                    {houses.map((h) => <th key={h.p.id} className="text-right font-medium">{h.p.city}</th>)}
                    <th className="text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-900/10">
                  {filled.map((m) => (
                    <tr key={m.month}>
                      <td>{capitalize(formatDate(`${m.month}-15`, "fr", { month: "long" }))}</td>
                      {houses.map((h) => <td key={h.p.id} className="text-right whitespace-nowrap">{formatXOF(h.months.find((x) => x.month === m.month)!.amount)}</td>)}
                      <td className="text-right font-semibold whitespace-nowrap">{formatXOF(m.amount)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t border-ink-900/30 font-semibold">
                  <tr>
                    <td>{year}</td>
                    {houses.map((h) => <td key={h.p.id} className="text-right whitespace-nowrap">{formatXOF(total(h.months).amount)}</td>)}
                    <td className="text-right whitespace-nowrap">{formatXOF(sum.amount)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Section>
        </>
      ) : (
        <Empty>Aucune réservation confirmée en {year}. Le graphique apparaîtra avec la première.</Empty>
      )}
    </>
  );
}
