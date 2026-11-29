// Lecture et modification du budget : revenus, charges fixes, enveloppes.
import { db, type Centimes, type Enveloppe, type Mois } from "./db";
import type { CleIcone } from "./icones";
import { idUnique, motCleDepuisNom } from "./texte";

// ---------- Revenu ----------

/** Total des revenus d'un mois. */
export async function revenuDuMois(mois: Mois): Promise<{ total: Centimes; noms: string[] }> {
  const revenus = await db.revenus.where("mois").equals(mois).toArray();
  return { total: revenus.reduce((s, r) => s + r.montant, 0), noms: revenus.map((r) => r.nom) };
}

/** Fixe le revenu total d'un mois (garde le nom et le jour du revenu existant). */
export async function enregistrerRevenu(mois: Mois, montant: Centimes): Promise<void> {
  await db.transaction("rw", db.revenus, async () => {
    const existants = await db.revenus.where("mois").equals(mois).toArray();
    const premier = existants[0];
    await db.revenus.where("mois").equals(mois).delete();
    await db.revenus.add({ mois, nom: premier?.nom ?? "Revenu", jour: premier?.jour ?? 1, montant });
  });
}

// ---------- Charges fixes ----------

export async function ajouterChargeFixe(nom: string, montant: Centimes, jour: number): Promise<void> {
  const ids = (await db.chargesFixes.toCollection().primaryKeys()) as string[];
  await db.chargesFixes.add({ id: idUnique(nom, ids), nom, montant, jour, motCle: motCleDepuisNom(nom) });
}

export async function supprimerChargeFixe(id: string): Promise<void> {
  await db.transaction("rw", db.chargesFixes, db.regles, async () => {
    await db.chargesFixes.delete(id);
    await db.regles.where("cible").equals("chargeFixe").and((r) => r.cibleId === id).delete();
  });
}

export const totalCharges = (charges: { montant: Centimes }[]) => charges.reduce((s, c) => s + c.montant, 0);

// ---------- Enveloppes ----------

export const budgetDe = (e: Enveloppe, mois: Mois): Centimes => e.budgets[mois] ?? 0;

const ENVELOPPES_PAR_DEFAUT: { nom: string; icone: CleIcone }[] = [
  { nom: "Courses", icone: "cart" },
  { nom: "Transport", icone: "bus" },
  { nom: "Sorties", icone: "ticket" },
  { nom: "Santé", icone: "heart" },
  { nom: "Imprévus", icone: "umbrella" },
  { nom: "Épargne", icone: "coins" },
];

/** Crée les enveloppes de base si aucune n'existe encore (départ à la main). */
export async function creerEnveloppesParDefaut(mois: Mois): Promise<void> {
  await db.transaction("rw", db.enveloppes, async () => {
    if ((await db.enveloppes.count()) > 0) return;
    const ids: string[] = [];
    await db.enveloppes.bulkAdd(
      ENVELOPPES_PAR_DEFAUT.map((e, ordre) => {
        const id = idUnique(e.nom, ids);
        ids.push(id);
        return { id, nom: e.nom, icone: e.icone, ordre, budgets: { [mois]: 0 } };
      }),
    );
  });
}

export async function ajouterEnveloppe(mois: Mois): Promise<string> {
  return db.transaction("rw", db.enveloppes, async () => {
    const toutes = await db.enveloppes.toArray();
    const nom = "Nouvelle enveloppe";
    const id = idUnique(nom, toutes.map((e) => e.id));
    const ordre = toutes.reduce((max, e) => Math.max(max, e.ordre), -1) + 1;
    await db.enveloppes.add({ id, nom, icone: "tag", ordre, budgets: { [mois]: 0 } });
    return id;
  });
}

export async function changerBudget(id: string, mois: Mois, montant: Centimes): Promise<void> {
  await db.enveloppes.update(id, { [`budgets.${mois}`]: Math.max(0, montant) });
}

export async function renommerEnveloppe(id: string, nom: string): Promise<void> {
  if (nom.trim()) await db.enveloppes.update(id, { nom: nom.trim() });
}

export async function changerIcone(id: string, icone: CleIcone): Promise<void> {
  await db.enveloppes.update(id, { icone });
}

/** Supprime une enveloppe sans dépense. Renvoie false si des dépenses y sont rattachées. */
export async function supprimerEnveloppe(id: string): Promise<boolean> {
  return db.transaction("rw", [db.enveloppes, db.depenses, db.regles], async () => {
    if ((await db.depenses.where("enveloppeId").equals(id).count()) > 0) return false;
    await db.enveloppes.delete(id);
    await db.regles.where("cible").equals("enveloppe").and((r) => r.cibleId === id).delete();
    return true;
  });
}
