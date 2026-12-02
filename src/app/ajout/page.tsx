"use client";

import { Suspense, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Download, Upload } from "lucide-react";
import { useSuggestions } from "@/components/Edition";
import { FormDepense, FormFrais } from "@/components/Formulaires";
import { EnTetePage, Segments, TitreSection } from "@/components/ui";
import { useMessage } from "@/components/Message";
import { useDonnees } from "@/components/useDonnees";
import { db, demanderStockagePersistant, type Reglages } from "@/lib/db";
import { dateCourte } from "@/lib/dates";
import { ajouterDepense, ajouterFraisFixe, changerReglages } from "@/lib/donnees";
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
  const suggestions = useSuggestions();

  return (
    <div className="flex flex-col gap-6">
      <EnTetePage titre="Ajouter" />
      <Segments
        libelle="Type d'ajout"
        options={[
          ["depense", "Dépense"],
          ["frais", "Frais fixe"],
        ]}
        valeur={type}
        onChange={setType}
      />

      <section className="carte p-5">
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
      </section>

      {donnees && (
        <>
          <section className="mt-4">
            <TitreSection titre="Ma paye" />
            <Paye key={`${donnees.reglages.paye}-${donnees.reglages.jourPaye}`} reglages={donnees.reglages} />
          </section>
          <section>
            <TitreSection titre="Sauvegarde" />
            <Sauvegarde derniere={donnees.reglages.derniereSauvegarde} />
          </section>
        </>
      )}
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
    <form id="paye" onSubmit={enregistrer} className="carte flex scroll-mt-6 flex-col gap-3 p-5">
      <div className="grid grid-cols-[1fr_7rem] gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="etiquette px-1">Montant</span>
          <span className="relative block">
            <input
              value={montant}
              onChange={(e) => setMontant(e.target.value)}
              inputMode="decimal"
              enterKeyHint="done"
              placeholder="0,00"
              className="champ num pr-10"
            />
            <span className="absolute top-1/2 right-4 -translate-y-1/2 text-muted">€</span>
          </span>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="etiquette px-1">Jour du mois</span>
          <input
            value={jour}
            onChange={(e) => setJour(e.target.value.replace(/\D/g, "").slice(0, 2))}
            inputMode="numeric"
            enterKeyHint="done"
            placeholder="1 à 31"
            className="champ num"
          />
        </label>
      </div>
      {change && (
        <button type="submit" className="bouton animate-fondu" disabled={!valide}>
          Enregistrer la paye
        </button>
      )}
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

  const classeLigne = "flex min-h-[60px] w-full items-center gap-3 px-4 py-2.5 text-left active:bg-surface";
  return (
    <>
      <ul className="carte divide-y divide-line overflow-hidden">
        <li>
          <button type="button" className={classeLigne} onClick={async () => (await sauvegarder()) && message("Sauvegarde enregistrée")}>
            <Download size={20} className="flex-none text-muted" aria-hidden="true" />
            <span className="flex-1">
              <span className="block text-[16px]">Sauvegarder mes données</span>
              <span className="block text-[13px] text-muted">{derniere ? `Dernière sauvegarde : ${dateCourte(derniere)}` : "Jamais sauvegardé"}</span>
            </span>
          </button>
        </li>
        <li>
          <button type="button" className={classeLigne} onClick={() => fichier.current?.click()}>
            <Upload size={20} className="flex-none text-muted" aria-hidden="true" />
            <span className="flex-1 text-[16px]">Restaurer une sauvegarde</span>
          </button>
          <input ref={fichier} type="file" accept=".json,application/json" onChange={restaurerFichier} className="hidden" />
        </li>
      </ul>
      {erreur && (
        <p role="alert" className="mt-2 px-1 text-[14px] text-over">
          {erreur}
        </p>
      )}
      <p className="mt-2 px-1 text-[13px] text-muted">Tes données ne quittent jamais ce téléphone : garde une sauvegarde dans Fichiers.</p>
    </>
  );
}
