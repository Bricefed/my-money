"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { lireReglages } from "@/lib/donnees";

/** Toutes les données, relues automatiquement à chaque changement. undefined pendant la lecture. */
export function useDonnees() {
  return useLiveQuery(async () => {
    const [reglages, frais, depenses] = await Promise.all([lireReglages(), db.chargesFixes.toArray(), db.depenses.toArray()]);
    return { reglages, frais, depenses };
  });
}
