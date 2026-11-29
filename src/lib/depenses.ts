import { db, type Depense, type Mois } from "./db";

/** Dépenses d'un mois, de la plus récente à la plus ancienne. */
export async function depensesDuMois(mois: Mois): Promise<Depense[]> {
  const liste = await db.depenses.where("date").between(`${mois}-01`, `${mois}-32`).toArray();
  return liste.sort((a, b) => b.date.localeCompare(a.date) || (b.id ?? 0) - (a.id ?? 0));
}

export async function ajouterDepense(d: Omit<Depense, "id">): Promise<number> {
  return (await db.depenses.add(d)) as number;
}

export async function modifierDepense(id: number, changements: Partial<Omit<Depense, "id">>): Promise<void> {
  await db.depenses.update(id, changements);
}

/** Supprime une dépense et la renvoie (pour pouvoir annuler). */
export async function supprimerDepense(id: number): Promise<Depense | undefined> {
  const d = await db.depenses.get(id);
  await db.depenses.delete(id);
  return d;
}

/** Remet une dépense supprimée (bouton « Annuler »). */
export async function restaurerDepense(d: Depense): Promise<void> {
  await db.depenses.put(d);
}
