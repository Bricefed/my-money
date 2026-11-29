// Sauvegarde et restauration de toutes les données en un fichier JSON.
// Le fichier reste sur l'appareil (Fichiers, clé USB…) : rien ne passe par internet.
import { db } from "./db";
import { aujourdhui } from "./dates";

const TABLES = ["revenus", "chargesFixes", "enveloppes", "depenses", "regles", "transferts", "reglages", "importees"] as const;
type NomTable = (typeof TABLES)[number];

export interface Sauvegarde {
  application: "my-money";
  format: 1;
  exporteeLe: string;
  donnees: Record<NomTable, unknown[]>;
}

export class ErreurSauvegarde extends Error {}

export async function exporterDonnees(): Promise<Sauvegarde> {
  return db.transaction("r", TABLES.map((t) => db.table(t)), async () => {
    const donnees = {} as Record<NomTable, unknown[]>;
    for (const t of TABLES) donnees[t] = await db.table(t).toArray();
    return { application: "my-money", format: 1, exporteeLe: new Date().toISOString(), donnees };
  });
}

export const nomFichierSauvegarde = () => `my-money-sauvegarde-${aujourdhui()}.json`;

/**
 * Enregistre le fichier : feuille de partage sur téléphone (« Enregistrer dans Fichiers »),
 * téléchargement direct sur ordinateur. Renvoie false si l'utilisateur a annulé.
 */
export async function enregistrerFichier(contenu: string, nom: string): Promise<boolean> {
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
  const s = await exporterDonnees();
  // Le fichier porte sa propre date : après restauration, « Dernière sauvegarde » reste juste.
  s.donnees.reglages = s.donnees.reglages.map((r) => ({ ...(r as object), derniereSauvegarde: aujourdhui() }));
  const ok = await enregistrerFichier(JSON.stringify(s, null, 2), nomFichierSauvegarde());
  if (ok) {
    await db.transaction("rw", db.reglages, async () => {
      const r = await db.reglages.get("app");
      await db.reglages.put({ theme: "systeme", ...r, cle: "app", derniereSauvegarde: aujourdhui() });
    });
  }
  return ok;
}

/** Vérifie qu'un fichier est bien une sauvegarde My Money. */
export function lireSauvegarde(texte: string): Sauvegarde {
  let s: unknown;
  try {
    s = JSON.parse(texte);
  } catch {
    throw new ErreurSauvegarde("Ce fichier n'est pas un JSON valide.");
  }
  const o = s as Partial<Sauvegarde>;
  if (o?.application !== "my-money") throw new ErreurSauvegarde("Ce fichier n'est pas une sauvegarde My Money.");
  if (o.format !== 1) throw new ErreurSauvegarde(`Format de sauvegarde ${String(o.format)} non pris en charge.`);
  for (const t of TABLES) {
    const v = o.donnees?.[t];
    if (v !== undefined && !Array.isArray(v)) throw new ErreurSauvegarde(`Sauvegarde abîmée : « ${t} » n'est pas une liste.`);
  }
  if (!o.donnees?.enveloppes?.length && !o.donnees?.chargesFixes?.length) {
    throw new ErreurSauvegarde("Cette sauvegarde ne contient ni enveloppe ni charge fixe.");
  }
  return o as Sauvegarde;
}

/** Remplace toutes les données de l'appareil par celles de la sauvegarde. */
export async function restaurer(s: Sauvegarde): Promise<void> {
  await db.transaction("rw", TABLES.map((t) => db.table(t)), async () => {
    for (const t of TABLES) {
      await db.table(t).clear();
      await db.table(t).bulkAdd(s.donnees[t] ?? []);
    }
    // Une sauvegarde valide vaut premier lancement terminé.
    const r = await db.reglages.get("app");
    await db.reglages.put({ theme: "systeme", ...r, cle: "app", installeeLe: r?.installeeLe ?? aujourdhui() });
  });
}

/** Efface toute la base de cet appareil. */
export async function effacerTout(): Promise<void> {
  await db.delete();
  try {
    localStorage.clear();
  } catch {}
}
