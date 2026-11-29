"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { Lock, Wallet } from "lucide-react";
import { db } from "@/lib/db";

// Accueil provisoire (étape 1) : vérifie que la base locale répond.
// Le vrai tableau de bord arrive à l'étape 3.
export default function Accueil() {
  const compte = useLiveQuery(async () => ({
    enveloppes: await db.enveloppes.count(),
    depenses: await db.depenses.count(),
    charges: await db.chargesFixes.count(),
  }));

  return (
    <section className="flex flex-col gap-4">
      <header className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-white">
          <Wallet size={20} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <h1 className="text-xl font-bold tracking-tight">Bonjour !</h1>
      </header>

      <div className="hero p-5">
        <p className="text-sm text-white/75">Étape 1 · fondations</p>
        <p className="mt-1 text-2xl font-bold tracking-tight">Base locale prête</p>
        <p className="num mt-3 text-sm text-white/75">
          {compte
            ? `${compte.enveloppes} enveloppes · ${compte.charges} charges fixes · ${compte.depenses} dépenses`
            : "Ouverture de la base…"}
        </p>
      </div>

      <p className="flex items-start gap-2 px-1 text-[13px] text-muted">
        <Lock size={15} strokeWidth={1.75} className="mt-0.5 flex-none" aria-hidden="true" />
        Tes données restent uniquement sur cet appareil. Le tableau de bord arrive à l&apos;étape 3.
      </p>
    </section>
  );
}
