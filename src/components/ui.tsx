"use client";

// Petits composants partagés, fidèles aux maquettes.
import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, type LucideIcon } from "lucide-react";
import type { Centimes } from "@/lib/db";
import { lireMontant, montantPourSaisie } from "@/lib/money";

/** Pastille ronde colorée contenant une icône. */
export function Bulle({ Icone, couleur, taille = 40 }: { Icone: LucideIcon; couleur: string; taille?: number }) {
  return (
    <span
      className="flex flex-none items-center justify-center rounded-full"
      style={{
        width: taille,
        height: taille,
        color: couleur,
        background: `color-mix(in srgb, ${couleur} var(--soft-pct), transparent)`,
      }}
    >
      <Icone size={Math.round(taille * 0.45)} strokeWidth={1.75} aria-hidden="true" />
    </span>
  );
}

/** En-tête d'écran secondaire : retour, titre centré, sous-titre. */
export function EnTete({ titre, sousTitre, retour }: { titre: string; sousTitre?: string; retour?: string | (() => void) }) {
  const classeRetour =
    "flex h-11 w-11 flex-none items-center justify-center rounded-full border border-line bg-surface active:scale-95";
  return (
    <header className="flex items-center justify-between gap-2 py-1">
      {typeof retour === "string" ? (
        <Link href={retour} aria-label="Retour" className={classeRetour}>
          <ChevronLeft size={18} aria-hidden="true" />
        </Link>
      ) : retour ? (
        <button type="button" onClick={retour} aria-label="Retour" className={classeRetour}>
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
      ) : (
        <span className="w-11" />
      )}
      <div className="min-w-0 text-center">
        <h1 className="text-[17px] font-semibold tracking-tight">{titre}</h1>
        {sousTitre && <p className="text-[12.5px] font-medium text-muted">{sousTitre}</p>}
      </div>
      <span className="w-11" />
    </header>
  );
}

/**
 * Champ de montant en euros, transmis en centimes à chaque frappe valide.
 * À la sortie du champ, un texte illisible revient à la dernière valeur.
 * `taille` : grand chiffre pour les revenus.
 */
export function ChampMontant({
  valeur,
  onValider,
  label,
  taille = "normal",
  className = "",
}: {
  valeur: Centimes;
  onValider: (centimes: Centimes) => void;
  label: string;
  taille?: "normal" | "grand" | "tresGrand" | "pilule";
  className?: string;
}) {
  const [texte, setTexte] = useState(montantPourSaisie(valeur));
  // Valeur changée ailleurs (curseur, autre écran) : on met le texte à jour,
  // sauf s'il dit déjà la même chose (« 19,5 » en cours de frappe = 1950).
  const [valeurAffichee, setValeurAffichee] = useState(valeur);
  if (valeur !== valeurAffichee) {
    setValeurAffichee(valeur);
    if (lireMontant(texte || "0") !== valeur) setTexte(montantPourSaisie(valeur));
  }

  const changer = (brut: string) => {
    const t = brut.replace(/[^\d,.\s]/g, "");
    setTexte(t);
    const c = lireMontant(t || "0");
    if (c !== null && c >= 0 && c !== valeur) onValider(c);
  };
  const quitter = () => {
    if (lireMontant(texte || "0") === null) setTexte(montantPourSaisie(valeur));
  };
  const styles = {
    normal: "min-h-12 text-base",
    grand: "min-h-[58px] text-[24px] font-semibold tracking-tight",
    tresGrand: "min-h-[62px] text-[30px] font-semibold tracking-tight",
    pilule: "min-h-11 rounded-full border-transparent bg-surface2 pr-7! pl-2 text-right font-semibold",
  }[taille];
  const euro = taille === "pilule" ? "right-3 text-base" : "right-4 text-xl";

  return (
    <span className={`relative block ${className}`}>
      <input
        aria-label={label}
        inputMode="decimal"
        enterKeyHint="done"
        placeholder="0"
        value={texte}
        onChange={(e) => changer(e.target.value)}
        onBlur={quitter}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        className={`champ num w-full pr-11 ${styles}`}
      />
      <span aria-hidden="true" className={`pointer-events-none absolute top-1/2 -translate-y-1/2 font-medium text-muted ${euro}`}>
        €
      </span>
    </span>
  );
}

/** Barre collée en bas de l'écran (résumé + bouton principal). */
export function PiedCollant({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="sticky bottom-0 z-10 -mx-4 mt-auto flex flex-col gap-2 border-t border-line bg-surface px-5 pt-3"
      style={{ paddingBottom: "max(env(safe-area-inset-bottom), 20px)" }}
    >
      {children}
    </div>
  );
}

export const classesBouton = {
  principal:
    "flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-accent px-5 text-base font-semibold text-accent-ink shadow-[0_6px_16px_rgba(47,60,244,.25)] transition-transform active:scale-[.97] disabled:opacity-40 disabled:shadow-none",
  secondaire:
    "flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-line bg-surface px-5 text-[15px] font-semibold transition-transform active:scale-[.97] disabled:opacity-40",
  pointille:
    "flex min-h-12 w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-dashed border-line px-5 text-[15px] font-semibold text-accent transition-transform active:scale-[.97]",
  lien: "inline-flex min-h-11 items-center gap-1 px-0.5 text-sm font-semibold text-accent",
};
