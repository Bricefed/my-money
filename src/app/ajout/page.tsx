"use client";

import { Suspense, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { FormDepense, FormFrais } from "@/components/Formulaires";
import { useMessage } from "@/components/Message";
import { useDonnees } from "@/components/useDonnees";
import { db, demanderStockagePersistant, type Reglages } from "@/lib/db";
import { dateCourte } from "@/lib/dates";
import { ajouterDepense, ajouterFraisFixe, changerReglages, libellesFrequents } from "@/lib/donnees";
import { lireMontant, montantPourSaisie } from "@/lib/money";
import { ErreurSauvegarde, lireSauvegarde, restaurer, sauvegarder } from "@/lib/sauvegarde";

export default function Ajout() {
  return (
    <Suspense>
      <PageAjout />
    </Suspense>
  );
}

function PageAjout() {
  const [type, setType] = useState<"depense" | "frais">(useSearchParams().get("type") === "frais" ? "frais" : "depense");
  const message = useMessage();
  const donnees = useDonnees();
  const suggestions = useLiveQuery(() => libellesFrequents(), []) ?? [];

  return (
    <div className="flex flex-1 flex-col gap-8">
      <div role="tablist" aria-label="Type d'ajout" className="mt-6 grid grid-cols-2 rounded-2xl bg-surface p-1">
        {(
          [
            ["depense", "Dépense"],
            ["frais", "Frais fixe"],
          ] as const
        ).map(([valeur, libelle]) => (
          <button
            key={valeur}
            type="button"
            role="tab"
            aria-selected={type === valeur}
            onClick={() => setType(valeur)}
            className={`min-h-11 rounded-xl text-[15px] font-semibold transition-colors ${type === valeur ? "bg-bg text-fg shadow-sm" : "text-muted"}`}
          >
            {libelle}
          </button>
        ))}
      </div>

      {type === "depense" ? (
        <FormDepense
          grand
          suggestions={suggestions}
          texteBouton="Ajouter la dépense"
          onValider={async (montant, libelle, date) => {
            const id = await ajouterDepense(montant, libelle, date);
            message("Dépense ajoutée", () => void db.depenses.delete(id));
          }}
        />
      ) : (
        <FormFrais
          texteBouton="Ajouter le frais fixe"
          onValider={async (nom, montant, jour) => {
            const id = await ajouterFraisFixe(nom, montant, jour);
            message("Frais fixe ajouté", () => void db.chargesFixes.delete(id));
          }}
        />
      )}

      <div className="mt-auto flex flex-col gap-6 border-t border-line pt-6">
        {donnees && <Paye key={`${donnees.reglages.paye}-${donnees.reglages.jourPaye}`} reglages={donnees.reglages} />}
        {donnees && <Sauvegarde derniere={donnees.reglages.derniereSauvegarde} />}
      </div>
    </div>
  );
}

/** Montant et jour de la paye. */
function Paye({ reglages }: { reglages: Reglages }) {
  const message = useMessage();
  const [montant, setMontant] = useState(reglages.paye ? montantPourSaisie(reglages.paye) : "");
  const [jour, setJour] = useState(reglages.jourPaye ? String(reglages.jourPaye) : "");

  const paye = lireMontant(montant);
  const j = Number(jour);
  const valide = !!paye && paye > 0 && Number.isInteger(j) && j >= 1 && j <= 31;
  const change = paye !== (reglages.paye ?? null) || j !== reglages.jourPaye;

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valide) return;
    await changerReglages({ paye: paye!, jourPaye: j });
    void demanderStockagePersistant();
    message("Paye enregistrée");
  };

  return (
    <form id="paye" onSubmit={enregistrer} className="scroll-mt-6">
      <div className="mb-2 flex min-h-6 items-center justify-between">
        <h2 className="etiquette">Ma paye (montant et jour)</h2>
        {change && valide && (
          <button type="submit" className="text-[14px] font-semibold text-accent">
            Enregistrer
          </button>
        )}
      </div>
      <div className="grid grid-cols-[1fr_7rem] gap-3">
        <label className="relative block">
          <span className="sr-only">Montant de la paye</span>
          <input
            value={montant}
            onChange={(e) => setMontant(e.target.value)}
            inputMode="decimal"
            placeholder="Montant"
            className="champ num pr-10"
          />
          <span className="absolute top-1/2 right-4 -translate-y-1/2 text-muted">€</span>
        </label>
        <label className="relative block">
          <span className="sr-only">Jour de paye</span>
          <input
            value={jour}
            onChange={(e) => setJour(e.target.value.replace(/\D/g, "").slice(0, 2))}
            inputMode="numeric"
            placeholder="Jour"
            className="champ num"
          />
        </label>
      </div>
      {/* Bouton invisible : la touche Entrée enregistre aussi. */}
      <button type="submit" hidden />
    </form>
  );
}

/** Sauvegarde et restauration en fichier JSON. */
function Sauvegarde({ derniere }: { derniere?: string }) {
  const message = useMessage();
  const fichier = useRef<HTMLInputElement>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  const restaurerFichier = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setErreur(null);
    try {
      const s = lireSauvegarde(await f.text());
      const nb = s.donnees.depenses.length;
      const ok = window.confirm(
        `Restaurer cette sauvegarde (${s.donnees.chargesFixes.length} frais fixes, ${nb} dépense${nb > 1 ? "s" : ""}) ?\n\n` +
          "Toutes les données actuelles de cet appareil seront remplacées.",
      );
      if (!ok) return;
      await restaurer(s);
      message("Sauvegarde restaurée");
    } catch (err) {
      setErreur(err instanceof ErreurSauvegarde ? err.message : "Impossible de lire ce fichier.");
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-5 text-[14px] font-semibold">
        <button type="button" className="min-h-11" onClick={async () => (await sauvegarder()) && message("Sauvegarde enregistrée")}>
          Sauvegarder
        </button>
        <button type="button" className="min-h-11" onClick={() => fichier.current?.click()}>
          Restaurer
        </button>
        <input ref={fichier} type="file" accept=".json,application/json" onChange={restaurerFichier} className="hidden" />
        <span className="ml-auto text-[13px] font-normal text-faint">{derniere ? `Dernière : ${dateCourte(derniere)}` : "Jamais sauvegardé"}</span>
      </div>
      {erreur && (
        <p role="alert" className="text-[14px] text-over">
          {erreur}
        </p>
      )}
    </div>
  );
}
