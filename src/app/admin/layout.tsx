import type { Metadata } from "next";
import { Hanken_Grotesk, Newsreader } from "next/font/google";
import type { ReactNode } from "react";

const body = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const heading = Newsreader({ subsets: ["latin"], axes: ["opsz"], variable: "--font-heading", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Tableau de bord", template: "%s · Tabara" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className={`${body.variable} ${heading.variable}`}>
      <body className="gestion min-h-dvh bg-lin-50 text-base">{children}</body>
    </html>
  );
}
