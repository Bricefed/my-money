"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Balayable } from "@/components/Balayable";
import { FeuilleAjoutDepense, FeuilleDepense, useSuppression } from "@/components/Edition";
import { Ligne } from "@/components/Ligne";
import { GrosMontant } from "@/components/Montant";
import { BoutonPlus, EnTetePage } from "@/components/ui";
import { useDonnees } from "@/components/useDonnees";
import type { Depense } from "@/lib/db";
import { aujourdhui, dateCourte, jourRelatif } from "@/lib/dates";
import { euros } from "@/lib/money";
import { dansPeriode, disponible, periodeDe, periodePrecedente, somme } from "@/lib/periode";

export default function Depenses() {
  const donnees = useDonnees();
  const supprimer = useSuppression();
  // 0 = période en cours, 1 = la précédente, etc.
  const [recul, setRecul] = useState(0);
  const [edition, setEdition] = useState<Depense | null>(null);
  const [ajout, setAjout] = useState(false);
  if (!donnees) return null;

  const { reglages, frais, depenses } = donnees;
  const jourPaye = reglages.jourPaye ?? 1;
  const auj = aujourdhui();
  let p = periodeDe(jourPaye, auj);
  for (let i = 0; i < recul; i++) p = periodePrecedente(p, jourPaye);
  const plusAncienne = depenses.reduce((min, d) => (d.date < min ? d.date : min), auj);
  const enCours = recul === 0;

  const liste = depenses.filter((d) => dansPeriode(d.date, p)).sort((a, b) => b.date.localeCompare(a.date) || (b.id ?? 0) - (a.id ?? 0));
  const parJour = new Map<string, Depense[]>();
  for (const d of liste) parJour.set(d.date, [...(parJour.get(d.date) ?? []), d]);
  const benefice = !enCours && reglages.paye ? disponible(reglages.paye, frais, depenses, p) : null;

  return (
    <div className="flex flex-col gap-6">
      <EnTetePage titre="Dépenses">
        <BoutonPlus
          libelle="Ajouter une dépense"
          onClick={() => {
            setRecul(0); // la nouvelle dépense apparaît dans la période en cours
            setAjout(true);
          }}
        />
      </EnTetePage>

      <section className="carte p-5">
        {/* Choix de la période */}
        <div className="-mx-2 -mt-2 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setRecul(recul + 1)}
            disabled={p.debut <= plusAncienne}
            aria-label="Période précédente"
            className="flex h-10 w-10 items-center justify-center rounded-full active:bg-surface disabled:opacity-25"
          >
            <ChevronLeft size={22} aria-hidden="true" />
          </button>
          <p className="text-center text-[14px] font-medium">
            {enCours ? "Période en cours" : `Du ${dateCourte(p.debut)} au ${dateCourte(p.fin)}`}
            {enCours && <span className="block text-[13px] font-normal text-muted">{`${dateCourte(p.debut)} → ${dateCourte(p.fin)}`}</span>}
          </p>
          <button
            type="button"
            onClick={() => setRecul(recul - 1)}
            disabled={enCours}
            aria-label="Période suivante"
            className="flex h-10 w-10 items-center justify-center rounded-full active:bg-surface disabled:opacity-25"
          >
            <ChevronRight size={22} aria-hidden="true" />
          </button>
        </div>

        <p className="etiquette mt-4">Total dépensé</p>
        <GrosMontant centimes={somme(liste)} className="block text-[44px] leading-none" />
        {benefice !== null && (
          <p className="mt-3 border-t border-line pt-3 text-[15px] text-muted">
            {benefice >= 0 ? "Bénéfice de la période : " : "Dépassement : "}
            <span className={`num font-semibold ${benefice < 0 ? "text-over" : "text-fg"}`}>{euros(Math.abs(benefice))}</span>
          </p>
        )}
      </section>

      {liste.length === 0 ? (
        <p className="carte p-4 text-[15px] text-muted">Aucune dépense pour cette période.</p>
      ) : (
        <>
          {[...parJour].map(([date, jour]) => (
            <section key={date}>
              <div className="mb-2 flex items-end justify-between px-1">
                <h2 className="titre-section">{jourRelatif(date, auj)}</h2>
                <span className="num text-[14px] text-muted">{euros(somme(jour))}</span>
              </div>
              <ul className="carte divide-y divide-line overflow-hidden">
                {jour.map((d) => (
                  <li key={d.id}>
                    <Balayable onSupprimer={() => supprimer.depense(d.id!)}>
                      <Ligne titre={d.libelle} montant={d.montant} negatif={false} onClick={() => setEdition(d)} />
                    </Balayable>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <p className="text-center text-[13px] text-faint">Glisse une dépense vers la gauche pour la supprimer.</p>
        </>
      )}

      {edition && <FeuilleDepense key={edition.id} depense={edition} onFermer={() => setEdition(null)} />}
      {ajout && <FeuilleAjoutDepense onFermer={() => setAjout(false)} />}
    </div>
  );
}
