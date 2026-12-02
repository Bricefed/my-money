// Lecture et écriture des données (tout reste dans IndexedDB, sur l'appareil).
import { db, type Centimes, type DateISO, type Depense, type FraisFixe, type Reglages } from "./db";

export async function lireReglages(): Promise<Reglages> {
  return (await db.reglages.get("app")) ?? { cle: "app" };
}

export async function changerReglages(modif: Partial<Omit<Reglages, "cle">>): Promise<void> {
  await db.transaction("rw", db.reglages, async () => {
    await db.reglages.put({ ...(await lireReglages()), ...modif, cle: "app" });
  });
}

// Dépenses

export async function ajouterDepense(montant: Centimes, libelle: string, date: DateISO): Promise<number> {
  return (await db.depenses.add({ montant, libelle: libelle.trim() || "Dépense", date })) as number;
}

export async function modifierDepense(id: number, modif: Omit<Depense, "id">): Promise<void> {
  await db.depenses.update(id, { ...modif, libelle: modif.libelle.trim() || "Dépense" });
}

export async function supprimerDepense(id: number): Promise<Depense | undefined> {
  const d = await db.depenses.get(id);
  await db.depenses.delete(id);
  return d;
}

/** Libellés les plus utilisés récemment, pour les proposer à la saisie. */
export async function libellesFrequents(n = 5): Promise<string[]> {
  const recentes = await db.depenses.orderBy("date").reverse().limit(60).toArray();
  const compte = new Map<string, number>();
  for (const d of recentes) compte.set(d.libelle, (compte.get(d.libelle) ?? 0) + 1);
  return [...compte.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([l]) => l);
}

// Frais fixes

export async function ajouterFraisFixe(nom: string, montant: Centimes, jour: number): Promise<string> {
  const id = crypto.randomUUID();
  await db.chargesFixes.add({ id, nom: nom.trim(), montant, jour });
  return id;
}

export async function modifierFraisFixe(id: string, modif: Omit<FraisFixe, "id">): Promise<void> {
  await db.chargesFixes.update(id, { ...modif, nom: modif.nom.trim() });
}

export async function supprimerFraisFixe(id: string): Promise<FraisFixe | undefined> {
  const f = await db.chargesFixes.get(id);
  await db.chargesFixes.delete(id);
  return f;
}
