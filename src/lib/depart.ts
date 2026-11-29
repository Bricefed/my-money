// Lecture et import du fichier de départ (depart.json).
import { db, type Centimes, type ChargeFixe, type Enveloppe, type Regle } from "./db";
import { aujourdhui, moisCourant } from "./dates";
import { cleIconeDepuis, type CleIcone } from "./icones";
import { versCentimes } from "./money";
import { idUnique, motCleDepuisNom } from "./texte";

/** Fichier lu et vérifié, montants convertis en centimes. Chaque élément peut être décoché. */
export interface FichierDepart {
  revenus: { nom: string; montant: Centimes; jour: number }[];
  chargesFixes: (ChargeFixe & { garder: boolean })[];
  enveloppes: { id: string; nom: string; icone: CleIcone; budget: Centimes; garder: boolean }[];
  regles: { motCle: string; cible: "chargeFixe" | "enveloppe"; cibleId: string; garder: boolean }[];
}

export class ErreurFichier extends Error {}

type Brut = Record<string, unknown>;

const estObjet = (v: unknown): v is Brut => typeof v === "object" && v !== null && !Array.isArray(v);

function liste(fichier: Brut, cle: string): Brut[] {
  const v = fichier[cle];
  if (v === undefined) return [];
  if (!Array.isArray(v) || !v.every(estObjet)) throw new ErreurFichier(`« ${cle} » doit être une liste d'objets.`);
  return v;
}

function texte(o: Brut, cle: string, ou: string, obligatoire = true): string {
  const v = o[cle];
  if (typeof v === "string" && v.trim()) return v.trim();
  if (!obligatoire && (v === undefined || v === "")) return "";
  throw new ErreurFichier(`${ou} : « ${cle} » manque ou n'est pas un texte.`);
}

function montant(o: Brut, cle: string, ou: string, parDefaut?: number): Centimes {
  const v = o[cle] ?? parDefaut;
  if (typeof v !== "number" || !Number.isFinite(v) || v < 0) {
    throw new ErreurFichier(`${ou} : « ${cle} » doit être un montant positif en euros (ex. 32.99).`);
  }
  return versCentimes(v);
}

function jour(o: Brut, ou: string): number {
  const v = o.jour ?? 1;
  if (typeof v !== "number" || !Number.isInteger(v) || v < 1 || v > 31) {
    throw new ErreurFichier(`${ou} : « jour » doit être un nombre entre 1 et 31.`);
  }
  return v;
}

/** Vérifie le contenu de depart.json et le convertit (centimes, icônes de l'app). */
export function lireDepart(contenu: string): FichierDepart {
  let fichier: unknown;
  try {
    fichier = JSON.parse(contenu);
  } catch {
    throw new ErreurFichier("Ce fichier n'est pas un JSON valide.");
  }
  if (!estObjet(fichier)) throw new ErreurFichier("Le fichier doit contenir un objet JSON.");
  if (fichier.version !== undefined && fichier.version !== 1) {
    throw new ErreurFichier(`Version ${String(fichier.version)} non prise en charge (attendue : 1).`);
  }

  const revenus = liste(fichier, "revenus").map((r, i) => {
    const ou = `Revenu n° ${i + 1}`;
    return { nom: texte(r, "nom", ou), montant: montant(r, "montant", ou), jour: jour(r, ou) };
  });

  // Les identifiants sont normalisés (« Loyer » → « loyer ») : on garde la correspondance pour les règles.
  const idsCharges = new Map<string, string>();
  const chargesFixes = liste(fichier, "chargesFixes").map((c, i) => {
    const nom = texte(c, "nom", `Charge fixe n° ${i + 1}`);
    const ou = `Charge « ${nom} »`;
    const brut = texte(c, "id", ou, false) || nom;
    const id = idUnique(brut, idsCharges.values());
    if (!idsCharges.has(brut)) idsCharges.set(brut, id);
    return {
      id,
      nom,
      montant: montant(c, "montant", ou),
      jour: jour(c, ou),
      motCle: texte(c, "motCle", ou, false) || motCleDepuisNom(nom),
      garder: true,
    };
  });

  const idsEnveloppes = new Map<string, string>();
  const enveloppes = liste(fichier, "enveloppes").map((e, i) => {
    const nom = texte(e, "nom", `Enveloppe n° ${i + 1}`);
    const ou = `Enveloppe « ${nom} »`;
    const brut = texte(e, "id", ou, false) || nom;
    const id = idUnique(brut, idsEnveloppes.values());
    if (!idsEnveloppes.has(brut)) idsEnveloppes.set(brut, id);
    const icone = typeof e.icone === "string" ? e.icone : undefined;
    return { id, nom, icone: cleIconeDepuis(icone, nom), budget: montant(e, "budgetPropose", ou, 0), garder: true };
  });

  const regles = liste(fichier, "regles").map((r, i) => {
    const ou = `Règle n° ${i + 1}`;
    const cible = r.cible;
    if (cible !== "chargeFixe" && cible !== "enveloppe") {
      throw new ErreurFichier(`${ou} : « cible » doit valoir « chargeFixe » ou « enveloppe ».`);
    }
    const idBrut = texte(r, "id", ou);
    const cibleId = (cible === "chargeFixe" ? idsCharges : idsEnveloppes).get(idBrut);
    if (!cibleId) throw new ErreurFichier(`${ou} : « ${idBrut} » ne correspond à aucune ${cible === "chargeFixe" ? "charge fixe" : "enveloppe"}.`);
    return { motCle: texte(r, "motCle", ou), cible, cibleId, garder: true } as const;
  });

  if (!revenus.length && !chargesFixes.length && !enveloppes.length) {
    throw new ErreurFichier("Le fichier ne contient ni revenu, ni charge fixe, ni enveloppe.");
  }
  return { revenus, chargesFixes, enveloppes, regles };
}

/** Une règle n'est gardée que si sa charge ou son enveloppe l'est aussi. */
export function regleActive(f: FichierDepart, r: FichierDepart["regles"][number]): boolean {
  const cibles = r.cible === "chargeFixe" ? f.chargesFixes : f.enveloppes;
  return r.garder && !!cibles.find((c) => c.id === r.cibleId)?.garder;
}

/**
 * Remplace toutes les données par la sélection du fichier.
 * Le revenu (total des revenus du fichier, ou celui corrigé à l'écran) est enregistré pour le mois en cours.
 */
export async function importerDepart(f: FichierDepart, revenuDuMois: Centimes): Promise<void> {
  const mois = moisCourant();
  const enveloppes: Enveloppe[] = f.enveloppes
    .filter((e) => e.garder)
    .map((e, ordre) => ({ id: e.id, nom: e.nom, icone: e.icone, ordre, budgets: { [mois]: e.budget } }));
  const charges: ChargeFixe[] = f.chargesFixes
    .filter((c) => c.garder)
    .map(({ id, nom, montant, jour, motCle }) => ({ id, nom, montant, jour, motCle }));
  const regles: Regle[] = f.regles
    .filter((r) => regleActive(f, r))
    .map(({ motCle, cible, cibleId }) => ({ motCle, cible, cibleId }));
  const nomRevenu = f.revenus.map((r) => r.nom).join(" + ") || "Revenu";
  const jourRevenu = f.revenus.length ? Math.min(...f.revenus.map((r) => r.jour)) : 1;

  await db.transaction("rw", [db.revenus, db.chargesFixes, db.enveloppes, db.depenses, db.regles, db.transferts], async () => {
    await Promise.all([
      db.revenus.clear(),
      db.chargesFixes.clear(),
      db.enveloppes.clear(),
      db.depenses.clear(),
      db.regles.clear(),
      db.transferts.clear(),
    ]);
    await db.revenus.add({ mois, nom: nomRevenu, montant: revenuDuMois, jour: jourRevenu });
    await db.chargesFixes.bulkAdd(charges);
    await db.enveloppes.bulkAdd(enveloppes);
    await db.regles.bulkAdd(regles);
  });
}

/** Marque le premier lancement comme terminé : l'app ouvre ensuite l'accueil. */
export async function terminerInstallation(): Promise<void> {
  const actuels = await db.reglages.get("app");
  await db.reglages.put({ theme: "systeme", ...actuels, cle: "app", installeeLe: aujourdhui() });
}
