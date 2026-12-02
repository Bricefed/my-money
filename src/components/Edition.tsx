"use client";

import { db, type Depense, type FraisFixe } from "@/lib/db";
import { modifierDepense, modifierFraisFixe, supprimerDepense, supprimerFraisFixe } from "@/lib/donnees";
import { Feuille } from "./Feuille";
import { FormDepense, FormFrais } from "./Formulaires";
import { useMessage } from "./Message";

const classeSupprimer = "min-h-12 rounded-2xl text-[15px] font-semibold text-over active:bg-surface";

/** Feuille « Modifier la dépense » avec suppression (annulable). */
export function FeuilleDepense({ depense, onFermer }: { depense: Depense; onFermer: () => void }) {
  const message = useMessage();
  const id = depense.id!;
  return (
    <Feuille titre="Modifier la dépense" onFermer={onFermer}>
      <FormDepense
        initial={depense}
        texteBouton="Enregistrer"
        onValider={async (montant, libelle, date) => {
          await modifierDepense(id, { montant, libelle, date });
          onFermer();
          message("Dépense modifiée");
        }}
      >
        <button
          type="button"
          className={classeSupprimer}
          onClick={async () => {
            const d = await supprimerDepense(id);
            onFermer();
            message("Dépense supprimée", d && (() => void db.depenses.add(d)));
          }}
        >
          Supprimer
        </button>
      </FormDepense>
    </Feuille>
  );
}

/** Feuille « Modifier le frais fixe » avec suppression (annulable). */
export function FeuilleFrais({ frais, onFermer }: { frais: FraisFixe; onFermer: () => void }) {
  const message = useMessage();
  return (
    <Feuille titre="Modifier le frais fixe" onFermer={onFermer}>
      <FormFrais
        initial={frais}
        texteBouton="Enregistrer"
        onValider={async (nom, montant, jour) => {
          await modifierFraisFixe(frais.id, { nom, montant, jour });
          onFermer();
          message("Frais fixe modifié");
        }}
      >
        <button
          type="button"
          className={classeSupprimer}
          onClick={async () => {
            const f = await supprimerFraisFixe(frais.id);
            onFermer();
            message("Frais fixe supprimé", f && (() => void db.chargesFixes.add(f)));
          }}
        >
          Supprimer
        </button>
      </FormFrais>
    </Feuille>
  );
}
