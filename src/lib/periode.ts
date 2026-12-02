// Une « période » va d'une paye (incluse) à la suivante (exclue).
import type { Centimes, DateISO, Depense, FraisFixe } from "./db";
import { ajouterJours, ecartJours, enDate, jourDuMois } from "./dates";

export interface Periode {
  /** Jour de la paye qui ouvre la période. */
  debut: DateISO;
  /** Veille de la prochaine paye. */
  fin: DateISO;
  prochainePaye: DateISO;
}

/** Période qui contient la date « jour ». */
export function periodeDe(jourPaye: number, jour: DateISO): Periode {
  const d = enDate(jour);
  let annee = d.getFullYear();
  let mois0 = d.getMonth();
  if (jour < jourDuMois(annee, mois0, jourPaye)) {
    mois0 -= 1; // la paye de ce mois n'est pas encore tombée
    if (mois0 < 0) [annee, mois0] = [annee - 1, 11];
  }
  const debut = jourDuMois(annee, mois0, jourPaye);
  const prochainePaye = jourDuMois(annee, mois0 + 1, jourPaye);
  return { debut, fin: ajouterJours(prochainePaye, -1), prochainePaye };
}

/** Période juste avant celle-ci. */
export function periodePrecedente(p: Periode, jourPaye: number): Periode {
  return periodeDe(jourPaye, ajouterJours(p.debut, -1));
}

export const dansPeriode = (date: DateISO, p: Periode) => date >= p.debut && date <= p.fin;

/** Jours restants avant la prochaine paye, aujourd'hui compris. */
export function joursRestants(p: Periode, jour: DateISO): number {
  return Math.max(1, ecartJours(jour, p.prochainePaye));
}

/** Date du prélèvement d'un frais fixe pendant la période. */
export function datePrelevement(f: FraisFixe, p: Periode): DateISO {
  const d = enDate(p.debut);
  const ceMois = jourDuMois(d.getFullYear(), d.getMonth(), f.jour);
  return ceMois >= p.debut ? ceMois : jourDuMois(d.getFullYear(), d.getMonth() + 1, f.jour);
}

export const somme = (liste: { montant: Centimes }[]) => liste.reduce((t, x) => t + x.montant, 0);

/** Disponible = paye − total des frais fixes − dépenses de la période. */
export function disponible(paye: Centimes, frais: FraisFixe[], depenses: Depense[], p: Periode): Centimes {
  return paye - somme(frais) - somme(depenses.filter((d) => dansPeriode(d.date, p)));
}

/** Budget du jour = disponible ÷ jours restants (arrondi au centime inférieur, jamais négatif). */
export function budgetDuJour(dispo: Centimes, jours: number): Centimes {
  return Math.max(0, Math.floor(dispo / jours));
}

/** Une ligne d'historique : dépense ou prélèvement d'un frais fixe. */
export interface Operation {
  cle: string;
  date: DateISO;
  libelle: string;
  montant: Centimes;
  depense?: Depense;
  frais?: FraisFixe;
}

export const operationDepense = (d: Depense): Operation => ({ cle: `d-${d.id}`, date: d.date, libelle: d.libelle, montant: d.montant, depense: d });

/** Prélèvements des frais fixes pendant une période. */
export function prelevements(frais: FraisFixe[], p: Periode): Operation[] {
  return frais.map((f) => ({ cle: `f-${f.id}-${p.debut}`, date: datePrelevement(f, p), libelle: f.nom, montant: f.montant, frais: f }));
}

/** Plus récente d'abord ; à date égale, la dernière dépense saisie d'abord. */
export const plusRecenteDabord = (a: Operation, b: Operation) =>
  b.date.localeCompare(a.date) || (b.depense?.id ?? 0) - (a.depense?.id ?? 0);
