"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db, type Depense, type FraisFixe } from "@/lib/db";
import { ajouterDepense, ajouterFraisFixe, libellesFrequents, modifierDepense, modifierFraisFixe, supprimerDepense, supprimerFraisFixe } from "@/lib/donnees";
import { Feuille } from "./Feuille";
import { FormDepense, FormFrais } from "./Formulaires";
import { useMessage } from "./Message";

const classeSupprimer = "min-h-12 rounded-2xl text-[15px] font-semibold text-over active:bg-surface";

/** Suppressions avec « Annuler » dans le message. */
export function useSuppression() {
  const message = useMessage();
  return {
    depense: async (id: number) => {
      const d = await supprimerDepense(id);
      message("Dépense supprimée", d && (() => void db.depenses.add(d)));
    },
    frais: async (id: string) => {
      const f = await supprimerFraisFixe(id);
      message("Frais fixe supprimé", f && (() => void db.chargesFixes.add(f)));
    },
  };
}

/** Libellés les plus utilisés, proposés en raccourcis. */
export function useSuggestions() {
  return useLiveQuery(() => libellesFrequents(), []) ?? [];
}

/** Feuille « Nouvelle dépense » (bouton + de l'onglet Dépenses). */
export function FeuilleAjoutDepense({ onFermer }: { onFermer: () => void }) {
  const message = useMessage();
  const suggestions = useSuggestions();
  return (
    <Feuille titre="Nouvelle dépense" onFermer={onFermer}>
      <FormDepense
        grand
        autoFocus
        suggestions={suggestions}
        texteBouton="Ajouter la dépense"
        onValider={async (montant, libelle, date) => {
          const id = await ajouterDepense(montant, libelle, date);
          onFermer();
          message("Dépense ajoutée", () => void db.depenses.delete(id));
        }}
      />
    </Feuille>
  );
}

/** Feuille « Nouveau frais fixe » (bouton + de l'onglet Frais fixes). */
export function FeuilleAjoutFrais({ onFermer }: { onFermer: () => void }) {
  const message = useMessage();
  return (
    <Feuille titre="Nouveau frais fixe" onFermer={onFermer}>
      <FormFrais
        autoFocus
        texteBouton="Ajouter le frais fixe"
        onValider={async (nom, montant, jour) => {
          const id = await ajouterFraisFixe(nom, montant, jour);
          onFermer();
          message("Frais fixe ajouté", () => void db.chargesFixes.delete(id));
        }}
      />
    </Feuille>
  );
}

/** Feuille « Modifier la dépense » avec suppression (annulable). */
export function FeuilleDepense({ depense, onFermer }: { depense: Depense; onFermer: () => void }) {
  const message = useMessage();
  const supprimer = useSuppression();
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
            onFermer();
            await supprimer.depense(id);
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
  const supprimer = useSuppression();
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
            onFermer();
            await supprimer.frais(frais.id);
          }}
        >
          Supprimer
        </button>
      </FormFrais>
    </Feuille>
  );
}
