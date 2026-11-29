"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActions } from "./Actions";
import { ChartNoAxesColumn, House, Plus, Settings, Wallet, type LucideIcon } from "lucide-react";

interface Onglet {
  href: string;
  label: string;
  Icone: LucideIcon;
}

const GAUCHE: Onglet[] = [
  { href: "/", label: "Accueil", Icone: House },
  { href: "/budget/", label: "Budget", Icone: Wallet },
];
const DROITE: Onglet[] = [
  { href: "/bilan/", label: "Bilan", Icone: ChartNoAxesColumn },
  { href: "/reglages/", label: "Réglages", Icone: Settings },
];

function estActif(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href.replace(/\/$/, ""));
}

function LienOnglet({ onglet, actif }: { onglet: Onglet; actif: boolean }) {
  const { href, label, Icone } = onglet;
  return (
    <Link
      href={href}
      aria-current={actif ? "page" : undefined}
      className={`flex min-h-[54px] flex-1 flex-col items-center justify-center gap-1 text-[11px] ${
        actif ? "font-semibold text-fg" : "font-medium text-muted"
      }`}
    >
      <Icone size={22} strokeWidth={1.75} aria-hidden="true" />
      <span>{label}</span>
    </Link>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  const { ouvrirAjout } = useActions();

  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface"
      style={{ paddingBottom: "max(env(safe-area-inset-bottom), 8px)" }}
    >
      <div className="mx-auto flex h-[64px] max-w-md items-center px-2.5">
        {GAUCHE.map((o) => (
          <LienOnglet key={o.href} onglet={o} actif={estActif(pathname, o.href)} />
        ))}
        <div className="flex flex-1 justify-center">
          <button
            type="button"
            onClick={ouvrirAjout}
            aria-label="Ajouter une dépense"
            className="-mt-8 flex h-[58px] w-[58px] items-center justify-center rounded-full border-4 border-surface bg-accent text-white shadow-[0_10px_24px_rgba(47,60,244,.38)] transition-transform active:scale-95"
          >
            <Plus size={26} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
        {DROITE.map((o) => (
          <LienOnglet key={o.href} onglet={o} actif={estActif(pathname, o.href)} />
        ))}
      </div>
    </nav>
  );
}
