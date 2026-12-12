import type { ReactNode } from "react";
import "./globals.css";

// Les balises <html>/<body> sont posées par app/[locale]/layout.tsx et app/admin/layout.tsx.
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
