"use client";

import { CalendarDays, ChartNoAxesColumn, ExternalLink, House, LogOut, Menu, NotebookText, RefreshCw, Settings, Sun, Tag, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { signOutAction } from "@/app/admin/actions";
import { Logo } from "@/components/site/Logo";
import { cn } from "@/lib/format";

const DAILY = [
  { href: "/admin", label: "Aujourd'hui", Icon: Sun },
  { href: "/admin/calendrier", label: "Calendrier", Icon: CalendarDays },
  { href: "/admin/reservations", label: "Réservations", Icon: NotebookText },
  { href: "/admin/revenus", label: "Revenus", Icon: ChartNoAxesColumn },
];
const MANAGE = [
  { href: "/admin/tarifs", label: "Tarifs", Icon: Tag },
  { href: "/admin/maisons", label: "Maisons", Icon: House },
  { href: "/admin/plateformes", label: "Plateformes", Icon: RefreshCw },
  { href: "/admin/reglages", label: "Réglages", Icon: Settings },
];

type Item = (typeof DAILY)[number];
const useActive = () => {
  const path = usePathname();
  return (href: string) => (href === "/admin" ? path === href : path.startsWith(href));
};

function Count({ n }: { n: number }) {
  return (
    <span className="ml-auto min-w-6 rounded-full bg-soleil-400 px-1.5 text-center text-sm font-semibold text-nuit-900 tabular-nums">
      {n}
      <span className="sr-only"> à encaisser</span>
    </span>
  );
}

function SideLink({ item: { href, label, Icon }, active, pending, onClick }: { item: Item; active: boolean; pending?: number; onClick?: () => void }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn("flex items-center gap-3 rounded-xs px-3 py-2.5", active ? "bg-marine-500 font-medium text-white" : "text-ink-900 hover:bg-lin-200/70")}
    >
      <Icon className="size-5 shrink-0" strokeWidth={1.6} aria-hidden /> {label}
      {pending ? <Count n={pending} /> : null}
    </Link>
  );
}

function Account({ email }: { email: string }) {
  return (
    <div className="space-y-1 border-t border-ink-900/10 pt-4">
      <p className="truncate px-3 pb-1 text-sm text-ink-500">{email}</p>
      <a href="/" target="_blank" className="flex items-center gap-3 rounded-xs px-3 py-2.5 hover:bg-lin-200/70">
        <ExternalLink className="size-5" strokeWidth={1.6} aria-hidden /> Voir le site
      </a>
      <form action={signOutAction}>
        <button className="flex w-full items-center gap-3 rounded-xs px-3 py-2.5 text-left hover:bg-lin-200/70">
          <LogOut className="size-5" strokeWidth={1.6} aria-hidden /> Se déconnecter
        </button>
      </form>
    </div>
  );
}

export function SideNav({ email, pending }: { email: string; pending: number }) {
  const active = useActive();
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col overflow-y-auto border-r border-ink-900/10 bg-lin-100 p-4 lg:flex">
      <Link href="/admin" className="px-3 pt-2 pb-8"><Logo className="h-11" /></Link>
      <nav aria-label="Tableau de bord" className="flex-1 space-y-1">
        {DAILY.map((i) => <SideLink key={i.href} item={i} active={active(i.href)} pending={i.href.endsWith("reservations") ? pending : 0} />)}
        <div className="h-5" />
        {MANAGE.map((i) => <SideLink key={i.href} item={i} active={active(i.href)} />)}
      </nav>
      <Account email={email} />
    </aside>
  );
}

/** Téléphone : barre du bas, comme dans une application. Le reste est dans « Menu ». */
export function BottomNav({ email, pending }: { email: string; pending: number }) {
  const active = useActive();
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  const more = [DAILY[3], ...MANAGE];
  const cls = (on: boolean) => cn("relative flex w-full flex-col items-center gap-1 px-1 pt-2.5 pb-2 text-xs", on ? "font-semibold text-marine-500" : "text-ink-700");
  return (
    <>
      <nav aria-label="Tableau de bord" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-ink-900/15 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {DAILY.slice(0, 3).map(({ href, label, Icon }) => (
          <Link key={href} href={href} aria-current={active(href) ? "page" : undefined} className={cls(active(href))}>
            <Icon className="size-6" strokeWidth={active(href) ? 2 : 1.5} aria-hidden /> {label}
            {href.endsWith("reservations") && pending > 0 && (
              <span className="absolute top-1.5 left-1/2 ml-1.5 min-w-5 rounded-full bg-soleil-400 px-1 text-center text-xs font-semibold text-nuit-900">
                {pending}<span className="sr-only"> à encaisser</span>
              </span>
            )}
          </Link>
        ))}
        <button type="button" onClick={() => dialog.current?.showModal()} className={cls(more.some((i) => active(i.href)))}>
          <Menu className="size-6" strokeWidth={1.5} aria-hidden /> Menu
        </button>
      </nav>
      <dialog
        ref={dialog}
        aria-label="Menu"
        onClick={(e) => e.target === e.currentTarget && close()}
        className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[85dvh] w-full max-w-none overflow-y-auto bg-lin-50 text-ink-900 backdrop:bg-nuit-900/50"
      >
        <div className="space-y-1 p-4 pb-8">
          <div className="flex items-center justify-between pb-2 pl-3">
            <p className="font-display text-2xl text-marine-500">Menu</p>
            <button type="button" onClick={close} aria-label="Fermer le menu" className="grid size-11 place-items-center"><X className="size-6" strokeWidth={1.5} aria-hidden /></button>
          </div>
          {more.map((i) => <SideLink key={i.href} item={i} active={active(i.href)} onClick={close} />)}
          <div className="h-3" />
          <Account email={email} />
        </div>
      </dialog>
    </>
  );
}
