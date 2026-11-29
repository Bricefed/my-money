// Lecture et modification du budget : revenus, charges fixes, enveloppes.
import { db, type Centimes, type ChargeFixe, type Enveloppe, type Mois, type Regle, type Revenu } from "./db";
import { decalerMois } from "./dates";
import type { CleIcone } from "./icones";
import { idUnique, motCleDepuisNom } from "./texte";

// ---------- Revenu ----------

/** Total des revenus d'un mois. */
export async function revenuDuMois(mois: Mois): Promise<{ total: Centimes; noms: string[] }> {
  const revenus = await db.revenus.where("mois").equals(mois).toArray();
  return { total: revenus.reduce((s, r) => s + r.montant, 0), noms: revenus.map((r) => r.nom) };
}

/**
 * Fixe le revenu total d'un mois. Garde le nom et le jour du revenu de ce mois,
 * ou à défaut du revenu le plus récent (un nouveau mois reprend « Salaire », etc.).
 */
export async function enregistrerRevenu(mois: Mois, montant: Centimes): Promise<void> {
  await db.transaction("rw", db.revenus, async () => {
    const modele =
      (await db.revenus.where("mois").equals(mois).first()) ?? (await db.revenus.orderBy("mois").last());
    await db.revenus.where("mois").equals(mois).delete();
    await db.revenus.add({ mois, nom: modele?.nom ?? "Revenu", jour: modele?.jour ?? 1, montant });
  });
}

// ---------- Charges fixes ----------

export async function ajouterChargeFixe(nom: string, montant: Centimes, jour: number, motCle?: string): Promise<void> {
  const ids = (await db.chargesFixes.toCollection().primaryKeys()) as string[];
  await db.chargesFixes.add({ id: idUnique(nom, ids), nom, montant, jour, motCle: motCle?.trim() || motCleDepuisNom(nom) });
}

export async function modifierChargeFixe(id: string, changements: Partial<Omit<ChargeFixe, "id">>): Promise<void> {
  await db.chargesFixes.update(id, changements);
}

/** Supprime une charge et ses règles ; renvoie de quoi annuler. */
export async function supprimerChargeFixe(id: string): Promise<{ charge?: ChargeFixe; regles: Regle[] }> {
  return db.transaction("rw", db.chargesFixes, db.regles, async () => {
    const charge = await db.chargesFixes.get(id);
    const liees = db.regles.where("cible").equals("chargeFixe").and((r) => r.cibleId === id);
    const regles = await liees.toArray();
    await liees.delete();
    await db.chargesFixes.delete(id);
    return { charge, regles };
  });
}

export async function restaurerChargeFixe({ charge, regles }: { charge?: ChargeFixe; regles: Regle[] }): Promise<void> {
  if (!charge) return;
  await db.transaction("rw", db.chargesFixes, db.regles, async () => {
    await db.chargesFixes.put(charge);
    await db.regles.bulkPut(regles);
  });
}

export const totalCharges = (charges: { montant: Centimes }[]) => charges.reduce((s, c) => s + c.montant, 0);

/** Marge pour les charges variables (électricité au réel, hors forfait…), comptée avec les charges fixes. */
export async function margeVariable(): Promise<Centimes> {
  return (await db.reglages.get("app"))?.margeVariable ?? 0;
}

export async function changerMargeVariable(montant: Centimes): Promise<void> {
  await db.transaction("rw", db.reglages, async () => {
    const r = await db.reglages.get("app");
    await db.reglages.put({ theme: "systeme", ...r, cle: "app", margeVariable: Math.max(0, montant) });
  });
}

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

// ---------- Nouveau mois ----------

/**
 * « Reprendre le budget du mois dernier » : copie les budgets des enveloppes
 * (et le revenu s'il n'est pas encore saisi). Renvoie une fonction d'annulation.
 */
export async function reprendreMoisPrecedent(mois: Mois): Promise<() => Promise<void>> {
  const precedent = decalerMois(mois, -1);
  return db.transaction("rw", db.enveloppes, db.revenus, async () => {
    const enveloppes = await db.enveloppes.toArray();
    const revenusAvant: Revenu[] = await db.revenus.where("mois").equals(mois).toArray();
    for (const e of enveloppes) {
      const montant = e.budgets[precedent];
      if (montant !== undefined) await db.enveloppes.update(e.id, { [`budgets.${mois}`]: montant });
    }
    if (revenusAvant.length === 0) {
      const anciens = await db.revenus.where("mois").equals(precedent).toArray();
      await db.revenus.bulkAdd(anciens.map((r) => ({ nom: r.nom, jour: r.jour, montant: r.montant, mois })));
    }
    return async () => {
      await db.transaction("rw", db.enveloppes, db.revenus, async () => {
        await db.enveloppes.bulkPut(enveloppes);
        await db.revenus.where("mois").equals(mois).delete();
        await db.revenus.bulkAdd(revenusAvant);
      });
    };
  });
}

/** Vrai si le mois précédent a au moins un budget d'enveloppe. */
export async function moisPrecedentDisponible(mois: Mois): Promise<boolean> {
  const precedent = decalerMois(mois, -1);
  return (await db.enveloppes.toArray()).some((e) => (e.budgets[precedent] ?? 0) > 0);
}
