"use client";

// Écran 04 « Budget du mois » (onglet Budget). ?mois=AAAA-MM pour préparer un autre mois.
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { useActions } from "@/components/Actions";
import { EditeurBudget } from "@/components/EditeurBudget";
import { classesBouton } from "@/components/ui";
import { moisPrecedentDisponible, reprendreMoisPrecedent } from "@/lib/budget";
import { decalerMois, libelleMois, moisCourant } from "@/lib/dates";
import type { Mois } from "@/lib/db";

export default function PageBudget() {
  return (
    <Suspense>
      <Budget />
    </Suspense>
  );
}

function Budget() {
  const parametre = useSearchParams().get("mois");
  const enCours = moisCourant();
  const [mois, setMois] = useState<Mois>(parametre && /^\d{4}-\d{2}$/.test(parametre) ? parametre : enCours);
  const { confirmer } = useActions();
  const reprisePossible = useLiveQuery(() => moisPrecedentDisponible(mois), [mois]);

  const changerMois = (m: Mois) => {
    setMois(m);
    window.history.replaceState(null, "", m === enCours ? window.location.pathname : `?mois=${m}`);
  };

  const reprendre = async () => {
    const annuler = await reprendreMoisPrecedent(mois);
    confirmer(`Montants de ${libelleMois(decalerMois(mois, -1)).toLowerCase()} repris`, () => void annuler());
  };

  return (
    <section className="flex flex-col gap-3.5">
      <div className="pt-1">
        <div className="-ml-2 flex items-center">
          <button
            type="button"
            aria-label="Mois précédent"
            onClick={() => changerMois(decalerMois(mois, -1))}
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted"
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <p className="text-[13px] font-medium text-muted">
            {libelleMois(mois)}
            {mois === enCours ? "" : mois < enCours ? " · clôturé" : " · à venir"}
          </p>
          <button
            type="button"
            aria-label="Mois suivant"
            disabled={mois >= decalerMois(enCours, 1)}
            onClick={() => changerMois(decalerMois(mois, 1))}
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted disabled:opacity-30"
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
        <h1 className="mt-0.5 text-2xl font-bold tracking-tight">Budget du mois</h1>
      </div>

      <EditeurBudget
        key={mois}
        mois={mois}
        lienCharges="/charges/"
        avantEnveloppes={
          reprisePossible && (
            <button type="button" onClick={reprendre} className={classesBouton.secondaire}>
              <RefreshCw size={18} aria-hidden="true" />
              Reprendre le budget du mois dernier
            </button>
          )
        }
      />
    </section>
  );
}
