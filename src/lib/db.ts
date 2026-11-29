import Dexie, { type EntityTable } from "dexie";

/** Tous les montants sont des entiers en centimes : 1 325,00 € → 132500. */
export type Centimes = number;
/** Mois au format « AAAA-MM », ex. « 2026-11 ». */
export type Mois = string;
/** Date au format « AAAA-MM-JJ », ex. « 2026-11-14 ». */
export type DateISO = string;

/** Revenu reçu un mois donné (salaire, allocation, aide…). */
export interface Revenu {
  id?: number;
  mois: Mois;
  nom: string;
  montant: Centimes;
  jour: number;
}

/** Prélèvement qui revient chaque mois (loyer, électricité…). */
export interface ChargeFixe {
  id: string;
  nom: string;
  montant: Centimes;
  jour: number;
  /** Mot recherché dans les libellés du relevé pour reconnaître le prélèvement. */
  motCle: string;
}

export interface Enveloppe {
  id: string;
  nom: string;
  /** Nom d'icône (voir les icônes de l'app). */
  icone: string;
  ordre: number;
  /** Budget par mois : { "2026-11": 25000 }. */
  budgets: Record<Mois, Centimes>;
}

export interface Depense {
  id?: number;
  montant: Centimes;
  enveloppeId: string;
  libelle: string;
  date: DateISO;
  source: "saisie" | "import";
}

/** « Ce libellé du relevé correspond à telle charge fixe ou telle enveloppe ». */
export interface Regle {
  id?: number;
  motCle: string;
  cible: "chargeFixe" | "enveloppe";
  cibleId: string;
}

/** Argent déplacé d'une enveloppe à une autre pour un mois donné. */
export interface Transfert {
  id?: number;
  mois: Mois;
  depuisId: string;
  versId: string;
  montant: Centimes;
  date: DateISO;
}

/**
 * Opération de relevé déjà traitée, pour ne pas la reproposer à l'import suivant
 * et pour afficher le statut des prélèvements dans Charges fixes.
 */
export interface OperationImportee {
  /** Identifiant stable : date|montant signé|libellé|rang (voir lib/releve.ts). */
  ref: string;
  mois: Mois;
  date: DateISO;
  /** Centimes, négatif pour un débit. */
  montant: Centimes;
  libelle: string;
  type: "depense" | "refusee" | "saisie" | "charge" | "entree";
  depenseId?: number;
  chargeId?: string;
  importeLe: DateISO;
}

export type Theme = "systeme" | "clair" | "sombre";

/** Une seule ligne, clé « app ». */
export interface Reglages {
  cle: "app";
  /** Date de fin du premier lancement. Tant qu'elle est absente, l'app ouvre /bienvenue. */
  installeeLe?: DateISO;
  dernierImport?: DateISO;
  derniereSauvegarde?: DateISO;
  /** Marge pour les charges variables, ajoutée aux charges fixes (centimes). */
  margeVariable?: Centimes;
  theme: Theme;
}

export const db = new Dexie("my-money") as Dexie & {
  revenus: EntityTable<Revenu, "id">;
  chargesFixes: EntityTable<ChargeFixe, "id">;
  enveloppes: EntityTable<Enveloppe, "id">;
  depenses: EntityTable<Depense, "id">;
  regles: EntityTable<Regle, "id">;
  transferts: EntityTable<Transfert, "id">;
  reglages: EntityTable<Reglages, "cle">;
  importees: EntityTable<OperationImportee, "ref">;
};

// Seuls les champs indexés sont listés ; les autres sont stockés librement.
db.version(1).stores({
  revenus: "++id, mois",
  chargesFixes: "id, jour",
  enveloppes: "id, ordre",
  depenses: "++id, date, enveloppeId, source",
  regles: "++id, motCle, cible",
  transferts: "++id, mois",
  reglages: "cle",
});
// Version 2 (étape 5) : mémoire des opérations de relevé déjà traitées.
db.version(2).stores({
  importees: "ref, mois, type, chargeId",
});

export const REGLAGES_DEFAUT: Reglages = { cle: "app", theme: "systeme" };

export async function lireReglages(): Promise<Reglages> {
  return (await db.reglages.get("app")) ?? REGLAGES_DEFAUT;
}

/** Demande au navigateur de ne pas effacer la base quand l'appareil manque de place. */
export async function demanderStockagePersistant(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}
