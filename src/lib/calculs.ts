// Règles de calcul du budget, toutes au même endroit.
import type { Centimes, DateISO, Depense, Enveloppe, Mois } from "./db";
import { budgetDe } from "./budget";

/** Nombre de jours du mois « AAAA-MM ». */
export function joursDansMois(mois: Mois): number {
  const [a, m] = mois.split("-").map(Number);
  return new Date(a, m, 0).getDate();
}

/** Jours restants dans le mois, aujourd'hui compris (le 14 d'un mois de 30 jours → 17). */
export function joursRestants(date: DateISO): number {
  return joursDansMois(date.slice(0, 7)) - Number(date.slice(8, 10)) + 1;
}

/** Reste à vivre = somme des budgets des enveloppes − dépenses du mois. */
export function resteAVivre(totalBudgets: Centimes, totalDepenses: Centimes): Centimes {
  return totalBudgets - totalDepenses;
}

/** Par jour = reste à vivre ÷ jours restants (jamais négatif). Par semaine = par jour × 7. */
export function parJour(reste: Centimes, jours: number): Centimes {
  return jours > 0 ? Math.max(0, Math.floor(reste / jours)) : 0;
}
export const parSemaine = (jour: Centimes): Centimes => jour * 7;

/** Jauge : vert sous 75 %, orange de 75 à 100 %, rouge au-delà. */
export type Jauge = "ok" | "warn" | "over";
export function jauge(depense: Centimes, budget: Centimes): Jauge {
  if (budget <= 0) return depense > 0 ? "over" : "ok";
  if (depense > budget) return "over";
  return depense / budget >= 0.75 ? "warn" : "ok";
}

export interface EtatEnveloppe {
  enveloppe: Enveloppe;
  budget: Centimes;
  depense: Centimes;
  reste: Centimes;
  /** Part utilisée, 0,5 = 50 % (peut dépasser 1). */
  ratio: number;
  jauge: Jauge;
}

export function etatsEnveloppes(enveloppes: Enveloppe[], depenses: Depense[], mois: Mois): EtatEnveloppe[] {
  const parEnveloppe = new Map<string, Centimes>();
  for (const d of depenses) parEnveloppe.set(d.enveloppeId, (parEnveloppe.get(d.enveloppeId) ?? 0) + d.montant);
  return enveloppes.map((enveloppe) => {
    const budget = budgetDe(enveloppe, mois);
    const depense = parEnveloppe.get(enveloppe.id) ?? 0;
    const ratio = budget > 0 ? depense / budget : depense > 0 ? 1 : 0;
    return { enveloppe, budget, depense, reste: budget - depense, ratio, jauge: jauge(depense, budget) };
  });
}

/** Couleurs CSS d'une jauge (barre, texte, fond pâle). */
export const COULEURS_JAUGE: Record<Jauge, { barre: string; texte: string; fond: string }> = {
  ok: { barre: "var(--ok)", texte: "var(--ok-text)", fond: "var(--ok-soft)" },
  warn: { barre: "var(--warn)", texte: "var(--warn-text)", fond: "var(--warn-soft)" },
  over: { barre: "var(--over)", texte: "var(--over-text)", fond: "var(--over-soft)" },
};

export const pourcent = (ratio: number) => `${Math.round(ratio * 100)} %`;
