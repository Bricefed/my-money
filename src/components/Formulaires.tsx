"use client";

import { useRef, useState } from "react";
import type { Centimes, DateISO } from "@/lib/db";
import { ajouterJours, aujourdhui } from "@/lib/dates";
import { lireMontant, montantPourSaisie } from "@/lib/money";

/** Largeur approximative d'un montant, en « ch » (largeur d'un chiffre) : virgules et espaces sont plus étroits. */
const largeurTexte = (t: string) => [...t].reduce((l, c) => l + (/\d/.test(c) ? 1 : 0.4), 0.15);

/** Entrée dans un champ : passe au champ suivant au lieu de valider le formulaire. */
function versSuivant(e: React.KeyboardEvent, suivant: React.RefObject<HTMLInputElement | null>) {
  if (e.key !== "Enter") return;
  e.preventDefault();
  suivant.current?.focus();
}

/** Champ montant en euros, clavier numérique. */
function ChampMontant({
  valeur,
  onChange,
  grand,
  autoFocus,
  onKeyDown,
}: {
  valeur: string;
  onChange: (v: string) => void;
  grand?: boolean;
  autoFocus?: boolean;
  onKeyDown?: (e: React.KeyboardEvent) => void;
}) {
  return (
    <label className={grand ? "flex items-baseline gap-2" : "relative block"}>
      <span className="sr-only">Montant en euros</span>
      <input
        value={valeur}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        inputMode="decimal"
        enterKeyHint="next"
        placeholder="0,00"
        autoComplete="off"
        autoFocus={autoFocus}
        // En grand, le champ prend la largeur du texte pour que « € » reste collé au montant.
        style={grand ? { width: `${largeurTexte(valeur || "0,00")}ch` } : undefined}
        className={
          grand ? "num max-w-[85%] min-w-0 bg-transparent text-[52px] font-semibold tracking-[-0.04em] outline-none placeholder:text-faint" : "champ num pr-10"
        }
      />
      <span className={grand ? "text-[26px] font-semibold text-faint" : "absolute top-1/2 right-4 -translate-y-1/2 text-muted"}>€</span>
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

/** Petite pastille cliquable (libellé fréquent, date). */
function Pastille({ actif, onClick, children }: { actif?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={actif}
      className={`min-h-9 rounded-full px-3.5 text-[14px] font-medium active:scale-95 ${actif ? "bg-fg text-bg" : "bg-surface text-muted"}`}
    >
      {children}
    </button>
  );
}

/** Montant, libellé, date. Sert à l'ajout et à la modification d'une dépense. */
export function FormDepense({
  initial,
  suggestions = [],
  texteBouton,
  onValider,
  grand,
  autoFocus,
  children,
}: {
  initial?: { montant: Centimes; libelle: string; date: DateISO };
  suggestions?: string[];
  texteBouton: string;
  onValider: (montant: Centimes, libelle: string, date: DateISO) => Promise<void>;
  grand?: boolean;
  autoFocus?: boolean;
  children?: React.ReactNode;
}) {
  const auj = aujourdhui();
  const hier = ajouterJours(auj, -1);
  const [montant, setMontant] = useState(initial ? montantPourSaisie(initial.montant) : "");
  const [libelle, setLibelle] = useState(initial?.libelle ?? "");
  const [date, setDate] = useState(initial?.date ?? auj);
  const [erreur, setErreur] = useState<string | null>(null);
  const champLibelle = useRef<HTMLInputElement>(null);
  const champMontant = useRef<HTMLDivElement>(null);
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
      champMontant.current?.querySelector("input")?.focus(); // prêt pour la suivante
    }
  };

  return (
    <form onSubmit={valider} className="flex flex-col gap-3">
      <div ref={champMontant}>
        <ChampMontant valeur={montant} onChange={setMontant} grand={grand} autoFocus={autoFocus} onKeyDown={(e) => versSuivant(e, champLibelle)} />
      </div>
      <input
        ref={champLibelle}
        value={libelle}
        onChange={(e) => setLibelle(e.target.value)}
        enterKeyHint="done"
        placeholder="Libellé (tabac, courses…)"
        aria-label="Libellé"
        className="champ"
      />
      {suggestions.length > 0 && (
        <div className="-mt-1 flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <Pastille key={s} actif={libelle === s} onClick={() => setLibelle(s)}>
              {s}
            </Pastille>
          ))}
        </div>
      )}
      <div className="flex items-center gap-2">
        <Pastille actif={date === auj} onClick={() => setDate(auj)}>
          Aujourd&apos;hui
        </Pastille>
        <Pastille actif={date === hier} onClick={() => setDate(hier)}>
          Hier
        </Pastille>
        <input
          type="date"
          value={date}
          max={auj}
          onChange={(e) => setDate(e.target.value)}
          aria-label="Date"
          className="champ min-h-9 flex-1 px-2.5 text-[14px]"
        />
      </div>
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
  autoFocus,
  children,
}: {
  initial?: { nom: string; montant: Centimes; jour: number };
  texteBouton: string;
  onValider: (nom: string, montant: Centimes, jour: number) => Promise<void>;
  autoFocus?: boolean;
  children?: React.ReactNode;
}) {
  const [nom, setNom] = useState(initial?.nom ?? "");
  const [montant, setMontant] = useState(initial ? montantPourSaisie(initial.montant) : "");
  const [jour, setJour] = useState(initial ? String(initial.jour) : "");
  const [erreur, setErreur] = useState<string | null>(null);
  const champMontant = useRef<HTMLDivElement>(null);
  const champJour = useRef<HTMLInputElement>(null);
  const champNom = useRef<HTMLInputElement>(null);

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
      champNom.current?.focus();
    }
  };

  // Entrée dans « Nom » → montant ; dans « Montant » → jour ; dans « Jour » → valide.
  return (
    <form onSubmit={valider} className="flex flex-col gap-3">
      <input
        ref={champNom}
        value={nom}
        onChange={(e) => setNom(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          champMontant.current?.querySelector("input")?.focus();
        }}
        enterKeyHint="next"
        autoFocus={autoFocus}
        placeholder="Nom (loyer, électricité…)"
        aria-label="Nom"
        className="champ"
      />
      <div ref={champMontant} className="grid grid-cols-[1fr_7rem] gap-3">
        <ChampMontant valeur={montant} onChange={setMontant} onKeyDown={(e) => versSuivant(e, champJour)} />
        <label className="relative block">
          <span className="sr-only">Jour du prélèvement</span>
          <input
            ref={champJour}
            value={jour}
            onChange={(e) => setJour(e.target.value.replace(/\D/g, "").slice(0, 2))}
            inputMode="numeric"
            enterKeyHint="done"
            placeholder="Jour"
            className="champ num"
          />
        </label>
      </div>
      <p className="-mt-1 px-1 text-[13px] text-muted">Le jour du mois où il est prélevé (1 à 31).</p>
      <Erreur texte={erreur} />
      <button type="submit" className="bouton mt-2">
        {texteBouton}
      </button>
      {children}
    </form>
  );
}
