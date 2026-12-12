"use client";

import { useParams } from "next/navigation";
import type { ComponentProps } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/format";

/** Lien du menu, souligné en jaune sur la page en cours. */
export function NavLink({ href, className, ...props }: ComponentProps<typeof Link>) {
  const pathname = usePathname();
  const property = (useParams() as { property?: string }).property;
  const current = typeof href === "string" ? href === pathname : href.pathname === pathname && "params" in href && "property" in href.params && href.params.property === property;
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={cn("decoration-soleil-500 decoration-2 underline-offset-8 hover:underline aria-[current=page]:underline", className)}
      {...props}
    />
  );
}
