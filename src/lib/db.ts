import Dexie, { type EntityTable } from "dexie";

/** Tous les montants sont des entiers en centimes : 1 325,00 € → 132500. */
export type Centimes = number;
/** Date au format « AAAA-MM-JJ », ex. « 2026-11-14 ». */
export type DateISO = string;

/** Prélèvement qui revient chaque mois (loyer, électricité…). */
export interface FraisFixe {
  id: string;
  nom: string;
  montant: Centimes;
  /** Jour du mois du prélèvement (1 à 31). */
  jour: number;
}

/** Dépense annexe de la période (tabac, courses, bar…). */
export interface Depense {
  id?: number;
  montant: Centimes;
  libelle: string;
  date: DateISO;
}

/** Une seule ligne, clé « app ». */
export interface Reglages {
  cle: "app";
  /** Montant de la paye (centimes). */
  paye?: Centimes;
  /** Jour du mois où tombe la paye (1 à 31). */
  jourPaye?: number;
  derniereSauvegarde?: DateISO;
}

export const db = new Dexie("my-money") as Dexie & {
  chargesFixes: EntityTable<FraisFixe, "id">;
  depenses: EntityTable<Depense, "id">;
  reglages: EntityTable<Reglages, "cle">;
};

// Versions 1 et 2 : ancienne app (enveloppes, import de relevé…), gardées pour la migration.
db.version(1).stores({
  revenus: "++id, mois",
  chargesFixes: "id, jour",
  enveloppes: "id, ordre",
  depenses: "++id, date, enveloppeId, source",
  regles: "++id, motCle, cible",
  transferts: "++id, mois",
  reglages: "cle",
});
db.version(2).stores({ importees: "ref, mois, type, chargeId" });

// Version 3 : app minimaliste. On reprend la paye, les frais fixes et les dépenses.
db.version(3)
  .stores({ depenses: "++id, date" })
  .upgrade(async (tx) => {
    const revenus: { mois: string; montant: number; jour: number }[] = await tx.table("revenus").toArray();
    const dernier = revenus.sort((a, b) => a.mois.localeCompare(b.mois)).at(-1);
    const ancien = await tx.table("reglages").get("app");
    await tx.table("reglages").put({
      cle: "app",
      paye: dernier?.montant,
      jourPaye: dernier?.jour,
      derniereSauvegarde: ancien?.derniereSauvegarde,
    } satisfies Reglages);

    // Les dépenses sans libellé prennent le nom de leur ancienne enveloppe.
    const noms = new Map<string, string>((await tx.table("enveloppes").toArray()).map((e) => [e.id, e.nom]));
    await tx.table("depenses").toCollection().modify((d) => {
      if (!d.libelle?.trim()) d.libelle = noms.get(d.enveloppeId) ?? "Dépense";
      delete d.enveloppeId;
      delete d.source;
    });
    await tx.table("chargesFixes").toCollection().modify((c) => {
      delete c.motCle;
    });
  });

// Version 4 : suppression des tables devenues inutiles.
db.version(4).stores({
  revenus: null,
  enveloppes: null,
  regles: null,
  transferts: null,
  importees: null,
});

/** Demande au navigateur de ne pas effacer la base quand l'appareil manque de place. */
export async function demanderStockagePersistant(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}
