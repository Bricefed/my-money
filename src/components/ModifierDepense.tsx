"use client";

// Écran 18 « Modifier une dépense ».
import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Trash } from "lucide-react";
import { useActions } from "./Actions";
import { Feuille, Puce } from "./Feuille";
import { ChampMontant, classesBouton } from "./ui";
import { db, type Depense } from "@/lib/db";
import { modifierDepense, restaurerDepense, supprimerDepense } from "@/lib/depenses";
import { iconeEnveloppe } from "@/lib/icones";

export function ModifierDepense({ depense, onFermer }: { depense: Depense; onFermer: () => void }) {
  const { confirmer } = useActions();
  const enveloppes = useLiveQuery(() => db.enveloppes.orderBy("ordre").toArray(), []);
  const [montant, setMontant] = useState(depense.montant);
  const [enveloppeId, setEnveloppeId] = useState(depense.enveloppeId);
  const [libelle, setLibelle] = useState(depense.libelle);
  const [date, setDate] = useState(depense.date);

  const id = depense.id!;
  const possible = montant > 0 && !!date && !!libelle.trim();

  const enregistrer = async () => {
    if (!possible) return;
    await modifierDepense(id, { montant, enveloppeId, libelle: libelle.trim(), date });
    onFermer();
    confirmer("Dépense modifiée");
  };

  const supprimer = async () => {
    const supprimee = await supprimerDepense(id);
    onFermer();
    confirmer(`« ${depense.libelle} » supprimée`, supprimee ? () => void restaurerDepense(supprimee) : undefined);
  };

  return (
    <Feuille titre="Modifier la dépense" onFermer={onFermer}>
      <label className="flex flex-col gap-1.5">
        <span className="text-[12.5px] font-medium text-muted">Montant</span>
        <ChampMontant label="Montant" valeur={montant} onValider={setMontant} taille="tresGrand" className="[&_input]:text-center" />
      </label>

      <p className="-mb-1.5 text-[12.5px] font-medium text-muted">Enveloppe</p>
      <div role="group" aria-label="Enveloppe" className="flex flex-wrap gap-2">
        {(enveloppes ?? []).map((e) => {
          const { Icone } = iconeEnveloppe(e.icone);
          return (
            <Puce key={e.id} active={e.id === enveloppeId} onClick={() => setEnveloppeId(e.id)}>
              <Icone size={18} strokeWidth={1.75} aria-hidden="true" />
              {e.nom}
            </Puce>
          );
        })}
      </div>

      <div className="flex gap-2">
        <input
          aria-label="Libellé"
          placeholder="Libellé"
          value={libelle}
          onChange={(e) => setLibelle(e.target.value)}
          className="champ min-h-11 flex-1 rounded-full!"
        />
        <input
          type="date"
          aria-label="Date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="champ num min-h-11 w-[146px]! flex-none rounded-full! px-3! text-sm!"
        />
      </div>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={supprimer}
          aria-label="Supprimer la dépense"
          className="flex h-[54px] w-[54px] flex-none items-center justify-center rounded-full border border-line bg-surface text-over-text active:scale-95"
        >
          <Trash size={22} strokeWidth={1.75} aria-hidden="true" />
        </button>
        <button type="button" onClick={enregistrer} disabled={!possible} className={classesBouton.principal}>
          Enregistrer
        </button>
      </div>
      {depense.source === "import" && (
        <p className="text-center text-xs text-muted">Dépense issue d&apos;un relevé bancaire importé.</p>
      )}
    </Feuille>
  );
}
