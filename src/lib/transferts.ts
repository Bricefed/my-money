// « Déplacer de l'argent » : on retire du budget prévu d'une enveloppe pour l'ajouter
// à une autre, pour un mois donné. Le reste à répartir ne change pas.
import { db, type Centimes, type Mois } from "./db";
import { aujourdhui } from "./dates";

export async function deplacerArgent(mois: Mois, depuisId: string, versId: string, montant: Centimes): Promise<number> {
  return db.transaction("rw", db.enveloppes, db.transferts, async () => {
    const [depuis, vers] = await Promise.all([db.enveloppes.get(depuisId), db.enveloppes.get(versId)]);
    if (!depuis || !vers || depuisId === versId || montant <= 0) throw new Error("Déplacement impossible");
    await db.enveloppes.update(depuisId, { [`budgets.${mois}`]: (depuis.budgets[mois] ?? 0) - montant });
    await db.enveloppes.update(versId, { [`budgets.${mois}`]: (vers.budgets[mois] ?? 0) + montant });
    return (await db.transferts.add({ mois, depuisId, versId, montant, date: aujourdhui() })) as number;
  });
}

/** Annule un déplacement : remet les montants et efface la trace. */
export async function annulerTransfert(id: number): Promise<void> {
  await db.transaction("rw", db.enveloppes, db.transferts, async () => {
    const t = await db.transferts.get(id);
    if (!t) return;
    const [depuis, vers] = await Promise.all([db.enveloppes.get(t.depuisId), db.enveloppes.get(t.versId)]);
    if (depuis) await db.enveloppes.update(t.depuisId, { [`budgets.${t.mois}`]: (depuis.budgets[t.mois] ?? 0) + t.montant });
    if (vers) await db.enveloppes.update(t.versId, { [`budgets.${t.mois}`]: (vers.budgets[t.mois] ?? 0) - t.montant });
    await db.transferts.delete(id);
  });
}
