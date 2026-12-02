"use client";

import { useState } from "react";
import { FeuilleDepense } from "@/components/Edition";
import { GrosMontant } from "@/components/Montant";
import { useDonnees } from "@/components/useDonnees";
import type { Depense } from "@/lib/db";
import { aujourdhui, dateCourte } from "@/lib/dates";
import { euros } from "@/lib/money";
import { dansPeriode, periodeDe, somme } from "@/lib/periode";

export default function Depenses() {
  const donnees = useDonnees();
  const [edition, setEdition] = useState<Depense | null>(null);
  if (!donnees) return null;

  const p = periodeDe(donnees.reglages.jourPaye ?? 1, aujourdhui());
  const liste = donnees.depenses
    .filter((d) => dansPeriode(d.date, p))
    .sort((a, b) => b.date.localeCompare(a.date) || (b.id ?? 0) - (a.id ?? 0));

  return (
    <div className="flex flex-col gap-8">
      <header className="pt-6">
        <p className="etiquette">
          Dépenses du {dateCourte(p.debut)} au {dateCourte(p.fin)}
        </p>
        <GrosMontant centimes={somme(liste)} className="mt-1 block text-[48px] leading-none" />
      </header>

      {liste.length === 0 ? (
        <p className="text-[15px] text-faint">Aucune dépense pour cette période.</p>
      ) : (
        <ul className="divide-y divide-line">
          {liste.map((d) => (
            <li key={d.id}>
              <button type="button" onClick={() => setEdition(d)} className="flex w-full items-center gap-3 py-3.5 text-left">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px]">{d.libelle}</span>
                  <span className="block text-[13px] text-muted">{dateCourte(d.date)}</span>
                </span>
                <span className="num text-[16px] font-medium">{euros(d.montant)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {edition && <FeuilleDepense key={edition.id} depense={edition} onFermer={() => setEdition(null)} />}
    </div>
  );
}
