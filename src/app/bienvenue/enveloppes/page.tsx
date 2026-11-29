"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { EditeurBudget } from "@/components/EditeurBudget";
import { classesBouton } from "@/components/ui";
import { creerEnveloppesParDefaut } from "@/lib/budget";
import { libelleMois, moisCourant } from "@/lib/dates";
import { terminerInstallation } from "@/lib/depart";
import { euros } from "@/lib/money";

// Écran 14 « Départ à la main : enveloppes » (étape 3 sur 3), aussi atteint après l'import du fichier.
export default function EnveloppesDepart() {
  const router = useRouter();
  const mois = moisCourant();
  const [enCours, setEnCours] = useState(false);

  // Départ à la main : on propose les enveloppes de base (sans effet si elles existent déjà).
  useEffect(() => {
    void creerEnveloppesParDefaut(mois);
  }, [mois]);

  const terminer = async () => {
    setEnCours(true);
    await terminerInstallation();
    router.replace("/");
  };

  return (
    <section className="flex flex-col gap-3.5 pb-7">
      <div className="pt-1">
        <span className="mb-2 inline-flex rounded-full bg-info-soft px-2 py-[3px] text-xs font-semibold text-accent">
          Étape 3 sur 3 · Répartis ton reste
        </span>
        <p className="text-[13px] font-medium text-muted">{libelleMois(mois)}</p>
        <h1 className="mt-0.5 text-2xl font-bold tracking-tight">Budget du mois</h1>
      </div>

      <EditeurBudget
        mois={mois}
        lienCharges="/bienvenue/charges/"
        pied={(nonReparti) => (
          <>
            <p className="mt-1.5 text-center text-[13px] leading-snug text-muted">
              {nonReparti === 0
                ? "Tout est réparti. Ton budget est prêt."
                : nonReparti > 0
                  ? `Il reste ${euros(nonReparti)} à placer. Tu pourras ajuster plus tard.`
                  : `Tu as réparti ${euros(-nonReparti)} de trop. Tu pourras ajuster plus tard.`}
            </p>
            <button type="button" onClick={terminer} disabled={enCours} className={classesBouton.principal}>
              Terminer et aller à l&apos;accueil
            </button>
          </>
        )}
      />
    </section>
  );
}
