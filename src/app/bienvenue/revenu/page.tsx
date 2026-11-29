"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { ChampMontant, EnTete, PiedCollant, classesBouton } from "@/components/ui";
import { enregistrerRevenu, revenuDuMois, totalCharges } from "@/lib/budget";
import { moisCourant } from "@/lib/dates";
import { db, type Centimes } from "@/lib/db";
import { euros } from "@/lib/money";

// Écran 13 « Départ à la main : revenu » (étape 2 sur 3).
export default function RevenuDepart() {
  const router = useRouter();
  const mois = moisCourant();
  const donnees = useLiveQuery(async () => ({
    charges: totalCharges(await db.chargesFixes.toArray()),
    revenu: (await revenuDuMois(mois)).total,
  }), [mois]);
  const [saisi, setSaisi] = useState<Centimes | null>(null);

  if (!donnees) return null;
  const revenu = saisi ?? donnees.revenu;

  const continuer = async () => {
    await enregistrerRevenu(mois, revenu);
    router.push("/bienvenue/enveloppes/");
  };

  return (
    <section className="flex flex-1 flex-col gap-3">
      <EnTete titre="Ton revenu" sousTitre="Étape 2 sur 3" retour="/bienvenue/charges/" />
      <p className="px-0.5 text-sm leading-normal text-muted">
        Combien vas-tu recevoir ce mois-ci ? Salaire, allocation, aides… indique le total.
      </p>

      <label className="card flex flex-col gap-1.5 p-4">
        <span className="text-[13.5px] font-medium text-muted">Revenu du mois</span>
        <ChampMontant label="Revenu du mois" valeur={revenu} onValider={setSaisi} taille="tresGrand" />
      </label>

      <div className="card flex flex-col gap-2 px-4 py-3.5">
        <div className="flex justify-between text-sm">
          <span className="text-muted">Charges fixes saisies</span>
          <span className="num font-semibold">− {euros(donnees.charges)}</span>
        </div>
        <div className="h-px bg-line" />
        <div className="flex items-baseline justify-between">
          <span className="font-semibold">Reste à répartir</span>
          <span className="num text-2xl font-semibold tracking-tight">{euros(revenu - donnees.charges)}</span>
        </div>
        <p className="text-[12.5px] text-muted">À l&apos;étape suivante, tu le répartis dans tes enveloppes.</p>
      </div>

      <PiedCollant>
        <button type="button" onClick={continuer} disabled={revenu <= 0} className={classesBouton.principal}>
          Continuer vers mes enveloppes
        </button>
      </PiedCollant>
    </section>
  );
}
