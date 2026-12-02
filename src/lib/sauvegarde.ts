// Sauvegarde et restauration de toutes les données en un fichier JSON.
// Le fichier reste sur l'appareil (Fichiers, clé USB…) : rien ne passe par internet.
import { db, type Depense, type FraisFixe, type Reglages } from "./db";
import { aujourdhui } from "./dates";

interface Donnees {
  chargesFixes: FraisFixe[];
  depenses: Depense[];
  reglages: Reglages[];
}

export interface Sauvegarde {
  application: "my-money";
  format: 2;
  exporteeLe: string;
  donnees: Donnees;
}

export class ErreurSauvegarde extends Error {}

export const nomFichierSauvegarde = () => `my-money-sauvegarde-${aujourdhui()}.json`;

/**
 * Enregistre le fichier : feuille de partage sur téléphone (« Enregistrer dans Fichiers »),
 * téléchargement direct sur ordinateur. Renvoie false si l'utilisateur a annulé.
 */
async function enregistrerFichier(contenu: string, nom: string): Promise<boolean> {
  const fichier = new File([contenu], nom, { type: "application/json" });
  const tactile = window.matchMedia("(pointer: coarse)").matches;
  if (tactile && navigator.canShare?.({ files: [fichier] })) {
    try {
      await navigator.share({ files: [fichier], title: nom });
      return true;
    } catch (e) {
      if ((e as Error).name === "AbortError") return false;
      // Partage impossible : on retombe sur le téléchargement.
    }
  }
  const url = URL.createObjectURL(fichier);
  const lien = Object.assign(document.createElement("a"), { href: url, download: nom });
  document.body.append(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
}

/** Sauvegarde complète, puis note la date de dernière sauvegarde. */
export async function sauvegarder(): Promise<boolean> {
  const date = aujourdhui();
  const donnees = await db.transaction("r", db.chargesFixes, db.depenses, db.reglages, async () => ({
    chargesFixes: await db.chargesFixes.toArray(),
    depenses: await db.depenses.toArray(),
    // Le fichier porte sa propre date : après restauration, « Dernière sauvegarde » reste juste.
    reglages: (await db.reglages.toArray()).map((r) => ({ ...r, derniereSauvegarde: date })),
  }));
  const s: Sauvegarde = { application: "my-money", format: 2, exporteeLe: new Date().toISOString(), donnees };
  const ok = await enregistrerFichier(JSON.stringify(s, null, 2), nomFichierSauvegarde());
  if (ok) await db.reglages.put(donnees.reglages[0] ?? { cle: "app", derniereSauvegarde: date });
  return ok;
}

const liste = (v: unknown, nom: string): unknown[] => {
  if (v === undefined) return [];
  if (!Array.isArray(v)) throw new ErreurSauvegarde(`Sauvegarde abîmée : « ${nom} » n'est pas une liste.`);
  return v;
};

/** Vérifie qu'un fichier est bien une sauvegarde My Money (format actuel ou ancienne app). */
export function lireSauvegarde(texte: string): Sauvegarde {
  let o: { application?: string; format?: number; exporteeLe?: string; donnees?: Record<string, unknown> };
  try {
    o = JSON.parse(texte);
  } catch {
    throw new ErreurSauvegarde("Ce fichier n'est pas un JSON valide.");
  }
  if (o?.application !== "my-money") throw new ErreurSauvegarde("Ce fichier n'est pas une sauvegarde My Money.");
  if (o.format !== 1 && o.format !== 2) throw new ErreurSauvegarde(`Format de sauvegarde ${String(o.format)} non pris en charge.`);
  const brut = o.donnees ?? {};
  const chargesFixes = liste(brut.chargesFixes, "chargesFixes") as FraisFixe[];
  const depenses = liste(brut.depenses, "depenses") as (Depense & { enveloppeId?: string; source?: string })[];
  let reglages = liste(brut.reglages, "reglages") as Reglages[];

  if (o.format === 1) {
    // Ancienne app : la paye vient du dernier revenu, le libellé vide prend le nom de l'enveloppe.
    const revenus = liste(brut.revenus, "revenus") as { mois: string; montant: number; jour: number }[];
    const dernier = [...revenus].sort((a, b) => a.mois.localeCompare(b.mois)).at(-1);
    const noms = new Map((liste(brut.enveloppes, "enveloppes") as { id: string; nom: string }[]).map((e) => [e.id, e.nom]));
    depenses.forEach((d) => {
      if (!d.libelle?.trim()) d.libelle = noms.get(d.enveloppeId ?? "") ?? "Dépense";
      delete d.enveloppeId;
      delete d.source;
    });
    chargesFixes.forEach((c) => delete (c as { motCle?: string }).motCle);
    reglages = [{ cle: "app", paye: dernier?.montant, jourPaye: dernier?.jour, derniereSauvegarde: reglages[0]?.derniereSauvegarde }];
  }

  if (!chargesFixes.length && !depenses.length && !reglages[0]?.paye) {
    throw new ErreurSauvegarde("Cette sauvegarde est vide.");
  }
  return { application: "my-money", format: 2, exporteeLe: o.exporteeLe ?? "", donnees: { chargesFixes, depenses, reglages } };
}

/** Remplace toutes les données de l'appareil par celles de la sauvegarde. */
export async function restaurer(s: Sauvegarde): Promise<void> {
  await db.transaction("rw", db.chargesFixes, db.depenses, db.reglages, async () => {
    await Promise.all([db.chargesFixes.clear(), db.depenses.clear(), db.reglages.clear()]);
    await db.chargesFixes.bulkAdd(s.donnees.chargesFixes);
    await db.depenses.bulkAdd(s.donnees.depenses);
    await db.reglages.bulkAdd(s.donnees.reglages.slice(0, 1));
  });
}
