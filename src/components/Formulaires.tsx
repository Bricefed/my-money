"use client";

import { useState } from "react";
import type { Centimes, DateISO } from "@/lib/db";
import { aujourdhui } from "@/lib/dates";
import { lireMontant, montantPourSaisie } from "@/lib/money";

/** Largeur approximative d'un montant, en « ch » (largeur d'un chiffre) : virgules et espaces sont plus étroits. */
const largeurTexte = (t: string) => [...t].reduce((l, c) => l + (/\d/.test(c) ? 1 : 0.4), 0.15);

/** Champ montant en euros, clavier numérique. */
function ChampMontant({
  valeur,
  onChange,
  grand,
  autoFocus,
}: {
  valeur: string;
  onChange: (v: string) => void;
  grand?: boolean;
  autoFocus?: boolean;
}) {
  return (
    <label className={grand ? "flex items-baseline gap-2" : "relative block"}>
      <span className="sr-only">Montant en euros</span>
      <input
        value={valeur}
        onChange={(e) => onChange(e.target.value)}
        inputMode="decimal"
        placeholder="0,00"
        autoComplete="off"
        autoFocus={autoFocus}
        // En grand, le champ prend la largeur du texte pour que « € » reste collé au montant.
        style={grand ? { width: `${largeurTexte(valeur || "0,00")}ch` } : undefined}
        className={
          grand
            ? "num max-w-[85%] min-w-0 bg-transparent text-[56px] font-semibold tracking-[-0.04em] outline-none placeholder:text-faint"
            : "champ num pr-10"
        }
      />
      <span className={grand ? "text-[28px] font-semibold text-faint" : "absolute top-1/2 right-4 -translate-y-1/2 text-muted"}>€</span>
    </label>
  );
}

function Erreur({ texte }: { texte: string | null }) {
  return texte ? (
    <p role="alert" className="text-[14px] text-over">
      {texte}
    </p>
  ) : null;
}

/** Montant, libellé, date. Sert à l'ajout et à la modification d'une dépense. */
export function FormDepense({
  initial,
  suggestions = [],
  texteBouton,
  onValider,
  grand,
  children,
}: {
  initial?: { montant: Centimes; libelle: string; date: DateISO };
  suggestions?: string[];
  texteBouton: string;
  onValider: (montant: Centimes, libelle: string, date: DateISO) => Promise<void>;
  grand?: boolean;
  children?: React.ReactNode;
}) {
  const [montant, setMontant] = useState(initial ? montantPourSaisie(initial.montant) : "");
  const [libelle, setLibelle] = useState(initial?.libelle ?? "");
  const [date, setDate] = useState(initial?.date ?? aujourdhui());
  const [erreur, setErreur] = useState<string | null>(null);
  const centimes = lireMontant(montant);

  const valider = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!centimes || centimes <= 0) return setErreur("Indique un montant.");
    if (!date) return setErreur("Indique une date.");
    setErreur(null);
    await onValider(centimes, libelle, date);
    if (!initial) {
      setMontant("");
      setLibelle("");
      setDate(aujourdhui());
    }
  };

  return (
    <form onSubmit={valider} className="flex flex-col gap-3">
      <ChampMontant valeur={montant} onChange={setMontant} grand={grand} />
      <input value={libelle} onChange={(e) => setLibelle(e.target.value)} placeholder="Libellé (tabac, courses…)" aria-label="Libellé" className="champ" />
      {suggestions.length > 0 && (
        <div className="-mt-1 flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setLibelle(s)}
              className="min-h-9 rounded-full bg-surface px-3.5 text-[14px] font-medium text-muted active:scale-95"
            >
              {s}
            </button>
          ))}
        </div>
      )}
      <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" className="champ" />
      <Erreur texte={erreur} />
      <button type="submit" className="bouton mt-2" disabled={!centimes || centimes <= 0}>
        {texteBouton}
      </button>
      {children}
    </form>
  );
}

/** Nom, montant, jour du prélèvement. Sert à l'ajout et à la modification d'un frais fixe. */
export function FormFrais({
  initial,
  texteBouton,
  onValider,
  children,
}: {
  initial?: { nom: string; montant: Centimes; jour: number };
  texteBouton: string;
  onValider: (nom: string, montant: Centimes, jour: number) => Promise<void>;
  children?: React.ReactNode;
}) {
  const [nom, setNom] = useState(initial?.nom ?? "");
  const [montant, setMontant] = useState(initial ? montantPourSaisie(initial.montant) : "");
  const [jour, setJour] = useState(initial ? String(initial.jour) : "");
  const [erreur, setErreur] = useState<string | null>(null);

  const valider = async (e: React.FormEvent) => {
    e.preventDefault();
    const centimes = lireMontant(montant);
    const j = Number(jour);
    if (!nom.trim()) return setErreur("Indique un nom.");
    if (!centimes || centimes <= 0) return setErreur("Indique un montant.");
    if (!Number.isInteger(j) || j < 1 || j > 31) return setErreur("Le jour va de 1 à 31.");
    setErreur(null);
    await onValider(nom, centimes, j);
    if (!initial) {
      setNom("");
      setMontant("");
      setJour("");
    }
  };

  return (
    <form onSubmit={valider} className="flex flex-col gap-3">
      <input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Nom (loyer, électricité…)" aria-label="Nom" className="champ" />
      <div className="grid grid-cols-[1fr_7rem] gap-3">
        <ChampMontant valeur={montant} onChange={setMontant} />
        <label className="relative block">
          <span className="sr-only">Jour du prélèvement</span>
          <input
            value={jour}
            onChange={(e) => setJour(e.target.value.replace(/\D/g, "").slice(0, 2))}
            inputMode="numeric"
            placeholder="Jour"
            className="champ num"
          />
        </label>
      </div>
      <Erreur texte={erreur} />
      <button type="submit" className="bouton mt-2">
        {texteBouton}
      </button>
      {children}
    </form>
  );
}
