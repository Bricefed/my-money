"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, LayoutGrid, Plus, Receipt, type LucideIcon } from "lucide-react";
import { clavierOuvert, useZoneVisible } from "./useZoneVisible";

const ONGLETS: { href: string; label: string; Icone: LucideIcon }[] = [
  { href: "/", label: "Accueil", Icone: House },
  { href: "/frais/", label: "Frais fixes", Icone: LayoutGrid },
  { href: "/depenses/", label: "Dépenses", Icone: Receipt },
  { href: "/ajout/", label: "Ajout", Icone: Plus },
];

export function BottomNav() {
  const pathname = usePathname();
  // Clavier ouvert : la barre se cache, sinon iOS la fait flotter au milieu de l'écran.
  if (clavierOuvert(useZoneVisible())) return null;

  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card/90 backdrop-blur-md"
      style={{ paddingBottom: "max(env(safe-area-inset-bottom), 8px)" }}
    >
      <div className="mx-auto flex h-[60px] max-w-md items-center px-2">
        {ONGLETS.map(({ href, label, Icone }) => {
          const actif = href === "/" ? pathname === "/" : pathname.startsWith(href.replace(/\/$/, ""));
          return (
            <Link
              key={href}
              href={href}
              aria-current={actif ? "page" : undefined}
              className={`flex min-h-[52px] flex-1 flex-col items-center justify-center gap-1 text-[11px] ${
                actif ? "font-semibold text-fg" : "font-medium text-muted"
              }`}
            >
              <Icone size={22} strokeWidth={actif ? 2 : 1.6} aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
