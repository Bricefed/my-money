"use client";

import { Plus } from "lucide-react";

/** Titre de page, avec une action à droite (bouton +…). */
export function EnTetePage({ titre, children }: { titre: string; children?: React.ReactNode }) {
  return (
    <header className="flex min-h-12 items-center justify-between gap-3 pt-3">
      <h1 className="titre">{titre}</h1>
      {children}
    </header>
  );
}

/** Titre de section au-dessus d'un bloc, avec une action à droite. */
export function TitreSection({ titre, children }: { titre: string; children?: React.ReactNode }) {
  return (
    <div className="mb-2 flex min-h-7 items-end justify-between gap-3 px-1">
      <h2 className="titre-section">{titre}</h2>
      {children}
    </div>
  );
}

/** Bouton rond « + ». */
export function BoutonPlus({ onClick, libelle }: { onClick: () => void; libelle: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={libelle}
      className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-fg text-bg active:scale-95"
    >
      <Plus size={22} strokeWidth={2.2} aria-hidden="true" />
    </button>
  );
}

/** Choix entre deux ou trois options (onglets segmentés). */
export function Segments<T extends string>({
  options,
  valeur,
  onChange,
  libelle,
}: {
  options: readonly (readonly [T, string])[];
  valeur: T;
  onChange: (v: T) => void;
  libelle: string;
}) {
  return (
    <div role="tablist" aria-label={libelle} className="grid auto-cols-fr grid-flow-col rounded-[14px] bg-line/70 p-1">
      {options.map(([v, texte]) => (
        <button
          key={v}
          type="button"
          role="tab"
          aria-selected={valeur === v}
          onClick={() => onChange(v)}
          className={`min-h-10 rounded-[10px] text-[15px] font-semibold transition-colors ${
            valeur === v ? "bg-card text-fg shadow-[0_1px_3px_rgba(0,0,0,.12)] dark:bg-[#3a3a41]" : "text-muted"
          }`}
        >
          {texte}
        </button>
      ))}
    </div>
  );
}
