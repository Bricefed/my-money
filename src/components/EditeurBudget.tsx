"use client";

// Cœur de l'écran « Budget du mois » : revenu, charges fixes, reste à répartir,
// et répartition dans les enveloppes. Utilisé au premier lancement (étape 3 sur 3)
// et dans l'onglet Budget.
import { useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { Check, ChevronRight, House, Plus, Trash, TriangleExclamationPoint } from "lucide-react";
import { Bulle, ChampMontant, classesBouton } from "@/components/ui";
import {
  ajouterEnveloppe,
  budgetDe,
  changerBudget,
  changerIcone,
  enregistrerRevenu,
  margeVariable,
  renommerEnveloppe,
  revenuDuMois,
  supprimerEnveloppe,
  totalCharges,
} from "@/lib/budget";
import { db, type Centimes, type Enveloppe, type Mois } from "@/lib/db";
import { iconeEnveloppe, iconeSuivante } from "@/lib/icones";
import { euros } from "@/lib/money";

const PAS_CURSEUR = 500; // 5 €

export function EditeurBudget({
  mois,
  lienCharges,
  avantEnveloppes,
  pied,
}: {
  mois: Mois;
  lienCharges: string;
  /** Contenu affiché juste avant la liste des enveloppes (ex. « Reprendre le budget du mois dernier »). */
  avantEnveloppes?: React.ReactNode;
  /** Contenu affiché sous les enveloppes, selon ce qui reste à répartir. */
  pied?: (nonReparti: Centimes) => React.ReactNode;
}) {
  const donnees = useLiveQuery(async () => {
    const [enveloppes, charges, revenu, marge] = await Promise.all([
      db.enveloppes.orderBy("ordre").toArray(),
      db.chargesFixes.toArray(),
      revenuDuMois(mois),
      margeVariable(),
    ]);
    return { enveloppes, nbCharges: charges.length, charges: totalCharges(charges) + marge, marge, revenu };
  }, [mois]);

  if (!donnees) return null;
  const { enveloppes, charges, nbCharges, marge, revenu } = donnees;
  const aRepartir = revenu.total - charges;
  const reparti = enveloppes.reduce((s, e) => s + budgetDe(e, mois), 0);
  const nonReparti = aRepartir - reparti;

  return (
    <>
      <div className="card flex flex-col gap-3 p-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-[13.5px] font-medium text-muted">
            Revenu du mois{revenu.noms.length && revenu.noms[0] !== "Revenu" ? ` · ${revenu.noms.join(" + ")}` : ""}
          </span>
          <ChampMontant label="Revenu du mois" valeur={revenu.total} onValider={(c) => enregistrerRevenu(mois, c)} taille="grand" />
        </label>
        <Link href={lienCharges} className="flex items-center gap-3 rounded-2xl bg-surface2 p-3 transition-transform active:scale-[.98]">
          <Bulle Icone={House} couleur="var(--accent)" />
          <span className="min-w-0 flex-1">
            <span className="block text-[14.5px] font-semibold">Charges fixes</span>
            <span className="block text-[12.5px] text-muted">
              {nbCharges} prélèvement{nbCharges > 1 ? "s" : ""}
              {marge > 0 && ` + ${euros(marge)} de variable`}
            </span>
          </span>
          <span className="num text-[14.5px] font-semibold">− {euros(charges)}</span>
          <ChevronRight size={18} className="text-muted" aria-hidden="true" />
        </Link>
        <div className="flex items-baseline justify-between px-0.5 pt-0.5">
          <span className="text-[14.5px] font-medium">Reste à répartir</span>
          <span className="num text-2xl font-semibold tracking-tight">{euros(aRepartir)}</span>
        </div>
      </div>

      <EtatNonReparti nonReparti={nonReparti} />

      <div className="mt-0.5 flex items-center justify-between">
        <h2 className="text-base font-semibold tracking-tight">Enveloppes</h2>
        <span className="num text-[13px] text-muted">
          {enveloppes.length} enveloppe{enveloppes.length > 1 ? "s" : ""} · {euros(reparti)}
        </span>
      </div>

      {avantEnveloppes}

      <div className="flex flex-col gap-2.5">
        {enveloppes.map((e) => (
          <CarteEnveloppe key={e.id} enveloppe={e} mois={mois} nonReparti={nonReparti} />
        ))}
      </div>

      <button type="button" onClick={() => ajouterEnveloppe(mois)} className={classesBouton.pointille}>
        <Plus size={18} aria-hidden="true" />
        Ajouter une enveloppe
      </button>

      {pied?.(nonReparti)}
    </>
  );
}

function EtatNonReparti({ nonReparti }: { nonReparti: Centimes }) {
  const etat =
    nonReparti > 0
      ? { fond: "bg-warn-soft border-warn", pastille: "bg-warn", texte: "text-warn-text", message: "À placer dans une enveloppe." }
      : nonReparti < 0
        ? { fond: "bg-over-soft border-over", pastille: "bg-over", texte: "text-over-text", message: "Tu as réparti plus que ton reste." }
        : { fond: "bg-ok-soft border-ok", pastille: "bg-ok", texte: "text-ok-text", message: "Tout est réparti, chaque euro a un rôle." };
  const Icone = nonReparti === 0 ? Check : TriangleExclamationPoint;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`sticky z-10 flex items-center gap-3 rounded-[18px] border px-4 py-3 shadow-[0_6px_16px_rgba(15,17,21,.06)] ${etat.fond}`}
      style={{ top: "max(env(safe-area-inset-top), 8px)" }}
    >
      <span className={`flex h-6 w-6 flex-none items-center justify-center rounded-full text-white ${etat.pastille}`}>
        <Icone size={15} strokeWidth={2.4} aria-hidden="true" />
      </span>
      <div className="flex-1 text-[13.5px] leading-snug">
        <p className="font-semibold">Reste non réparti</p>
        <p className={etat.texte}>{etat.message}</p>
      </div>
      <p className="num text-xl font-semibold">{euros(nonReparti)}</p>
    </div>
  );
}

function CarteEnveloppe({ enveloppe: e, mois, nonReparti }: { enveloppe: Enveloppe; mois: Mois; nonReparti: Centimes }) {
  const { Icone, couleur } = iconeEnveloppe(e.icone);
  const budget = budgetDe(e, mois);
  // Le curseur va jusqu'à ce qu'il reste à placer (au moins 100 €), arrondi au pas.
  const max = Math.ceil(Math.max(budget + Math.max(nonReparti, 0), budget, 10000) / PAS_CURSEUR) * PAS_CURSEUR;

  const supprimer = async () => {
    if (!(await supprimerEnveloppe(e.id))) {
      alert(`« ${e.nom} » contient des dépenses : déplace-les d'abord dans une autre enveloppe.`);
    }
  };

  return (
    <div className="card flex flex-col gap-1 py-2.5 pr-1.5 pl-2.5">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => changerIcone(e.id, iconeSuivante(e.icone))}
          aria-label={`Changer l'icône de ${e.nom}`}
          className="rounded-full transition-transform active:scale-95"
        >
          <Bulle Icone={Icone} couleur={couleur} taille={44} />
        </button>
        <NomEnveloppe id={e.id} nom={e.nom} />
        <ChampMontant
          label={`Budget de ${e.nom}`}
          valeur={budget}
          onValider={(c) => changerBudget(e.id, mois, c)}
          taille="pilule"
          className="w-24 flex-none"
        />
        <button
          type="button"
          onClick={supprimer}
          aria-label={`Supprimer l'enveloppe ${e.nom}`}
          className="flex h-11 w-11 flex-none items-center justify-center rounded-full text-muted active:scale-95"
        >
          <Trash size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
      <input
        type="range"
        min={0}
        max={max}
        step={PAS_CURSEUR}
        value={budget}
        onChange={(ev) => changerBudget(e.id, mois, Number(ev.target.value))}
        aria-label={`Curseur du budget de ${e.nom}`}
        className="h-[30px] w-full px-1.5 accent-accent"
      />
    </div>
  );
}

function NomEnveloppe({ id, nom }: { id: string; nom: string }) {
  const [texte, setTexte] = useState(nom);
  const [nomAffiche, setNomAffiche] = useState(nom);
  if (nom !== nomAffiche) {
    setNomAffiche(nom);
    setTexte(nom);
  }
  return (
    <input
      aria-label="Nom de l'enveloppe"
      value={texte}
      onChange={(ev) => setTexte(ev.target.value)}
      onBlur={() => (texte.trim() ? renommerEnveloppe(id, texte) : setTexte(nom))}
      onKeyDown={(ev) => ev.key === "Enter" && ev.currentTarget.blur()}
      onFocus={(ev) => ev.currentTarget.select()}
      className="min-h-11 min-w-0 flex-1 rounded-xl border border-transparent bg-transparent px-2 text-[15.5px] font-semibold outline-none hover:bg-surface2 focus:border-accent focus:bg-surface"
    />
  );
}
