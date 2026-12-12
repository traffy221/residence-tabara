import type { ReactNode } from "react";
import { BottomNav, SideNav } from "@/components/admin/Nav";
import { listBookings, requireAdmin } from "@/lib/data/admin";
import { isDemoMode } from "@/lib/env";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const [session, pending] = await Promise.all([requireAdmin(), listBookings({ status: "pending_payment" })]);
  return (
    <div className="min-h-dvh lg:flex">
      <SideNav email={session.email} pending={pending.length} />
      <main className="min-w-0 flex-1 pb-24 lg:pb-12">
        {isDemoMode && <p className="bg-soleil-400/40 px-4 py-2 text-sm text-nuit-900 sm:px-8">Mode démo : données d&apos;exemple, effacées au redémarrage.</p>}
        <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-8 lg:pt-12">{children}</div>
      </main>
      <BottomNav email={session.email} pending={pending.length} />
    </div>
  );
}
