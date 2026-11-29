"use client";

import { useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { Plus, Trash } from "lucide-react";
import { Bulle, EnTete, PiedCollant, classesBouton } from "@/components/ui";
import { ajouterChargeFixe, supprimerChargeFixe, totalCharges } from "@/lib/budget";
import { db } from "@/lib/db";
import { iconeCharge } from "@/lib/icones";
import { euros, lireMontant } from "@/lib/money";

const SUGGESTIONS = ["Loyer", "Électricité", "Internet", "Téléphone", "Assurance habitation", "Mutuelle", "Abonnements"];

// Écran 12 « Départ à la main : charges fixes » (étape 1 sur 3).
export default function ChargesDepart() {
  const charges = useLiveQuery(() => db.chargesFixes.orderBy("jour").toArray(), []);
  const [nom, setNom] = useState("");
  const [montant, setMontant] = useState("");
  const [jour, setJour] = useState("");

  const centimes = lireMontant(montant);
  const jourNum = Number(jour);
  const valide = !!nom.trim() && centimes !== null && centimes > 0 && Number.isInteger(jourNum) && jourNum >= 1 && jourNum <= 31;

  const ajouter = async () => {
    if (!valide) return;
    await ajouterChargeFixe(nom.trim(), centimes, jourNum);
    setNom("");
    setMontant("");
    setJour("");
  };

  const liste = charges ?? [];
  const n = liste.length;

  return (
    <section className="flex flex-1 flex-col gap-3">
      <EnTete titre="Tes charges fixes" sousTitre="Étape 1 sur 3" retour="/bienvenue/" />
      <p className="px-0.5 text-sm leading-normal text-muted">
        Loyer, électricité, abonnements… Ajoute ce qui est prélevé chaque mois, avec son jour de prélèvement.
      </p>

      {n > 0 && (
        <div className="card py-1 pr-1.5 pl-2.5">
          {liste.map((c) => {
            const { Icone, couleur } = iconeCharge(c.nom);
            return (
              <div key={c.id} className="flex items-center gap-3 py-1.5">
                <Bulle Icone={Icone} couleur={couleur} taille={36} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14.5px] font-semibold">{c.nom}</p>
                  <p className="text-[12.5px] text-muted">Le {c.jour} du mois</p>
                </div>
                <p className="num text-[14.5px] font-semibold">{euros(c.montant)}</p>
                <button
                  type="button"
                  onClick={() => supprimerChargeFixe(c.id)}
                  aria-label={`Retirer ${c.nom}`}
                  className="flex h-11 w-11 items-center justify-center rounded-full text-muted active:scale-95"
                >
                  <Trash size={18} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <form
        className="card flex flex-col gap-2.5 p-3.5"
        onSubmit={(e) => {
          e.preventDefault();
          void ajouter();
        }}
      >
        <h2 className="text-sm font-semibold">Ajouter une charge</h2>
        <div role="group" aria-label="Suggestions de noms" className="-mx-3.5 flex gap-1.5 overflow-x-auto px-3.5 py-0.5 [scrollbar-width:none]">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setNom(s)}
              className={`min-h-9 flex-none rounded-full border px-3 text-[13px] whitespace-nowrap ${
                nom === s ? "border-ink bg-ink font-semibold text-ink-text" : "border-line bg-surface font-medium"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <label className="flex flex-col gap-1 text-[12.5px] font-medium text-muted">
          Nom
          <input className="champ text-fg" value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ex. Loyer" />
        </label>
        <div className="flex gap-2.5">
          <label className="flex min-w-0 flex-1 flex-col gap-1 text-[12.5px] font-medium text-muted">
            Montant (€)
            <input
              className="champ num text-fg"
              inputMode="decimal"
              value={montant}
              onChange={(e) => setMontant(e.target.value.replace(/[^\d,.\s]/g, ""))}
              placeholder="0,00"
            />
          </label>
          <label className="flex w-[110px] flex-none flex-col gap-1 text-[12.5px] font-medium text-muted">
            Jour du mois
            <input
              className="champ num text-fg"
              inputMode="numeric"
              value={jour}
              onChange={(e) => setJour(e.target.value.replace(/\D/g, "").slice(0, 2))}
              placeholder="1 à 31"
            />
          </label>
        </div>
        <button type="submit" disabled={!valide} className={classesBouton.secondaire}>
          <Plus size={18} aria-hidden="true" />
          Ajouter cette charge
        </button>
      </form>

      <PiedCollant>
        <div className="flex justify-between text-[13px] text-muted">
          <span>{n === 0 ? "Aucune charge fixe" : `${n} charge${n > 1 ? "s" : ""} fixe${n > 1 ? "s" : ""}`}</span>
          <span className="num font-semibold text-fg">{euros(totalCharges(liste))}</span>
        </div>
        <Link href="/bienvenue/revenu/" className={classesBouton.principal}>
          {n === 0 ? "Je n'ai pas de charge fixe" : "Continuer"}
        </Link>
      </PiedCollant>
    </section>
  );
}
