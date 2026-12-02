import type { DateISO } from "./db";

const deux = (n: number) => String(n).padStart(2, "0");

/** Date JavaScript → « AAAA-MM-JJ » (heure locale, pas UTC). */
export function versISO(d: Date): DateISO {
  return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
}

/** « AAAA-MM-JJ » → Date JavaScript à minuit, heure locale. */
export function enDate(d: DateISO): Date {
  return new Date(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));
}

/** Date du jour au format « AAAA-MM-JJ ». */
export function aujourdhui(): DateISO {
  return versISO(new Date());
}

/** Nombre de jours entre deux dates (b − a). */
export function ecartJours(a: DateISO, b: DateISO): number {
  return Math.round((enDate(b).getTime() - enDate(a).getTime()) / 86_400_000);
}

export function ajouterJours(d: DateISO, n: number): DateISO {
  const x = enDate(d);
  x.setDate(x.getDate() + n);
  return versISO(x);
}

/** Le jour « jour » d'un mois, ramené au dernier jour si le mois est trop court (31 → 28 février). */
export function jourDuMois(annee: number, mois0: number, jour: number): DateISO {
  const dernier = new Date(annee, mois0 + 1, 0).getDate();
  return versISO(new Date(annee, mois0, Math.min(jour, dernier)));
}

/** « 2026-11-02 » → « 2 nov. » */
export function dateCourte(d: DateISO): string {
  return enDate(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

/** « 2026-11-02 » → « lundi 2 novembre » */
export function dateLongue(d: DateISO): string {
  return enDate(d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
}

const majuscule = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** « Aujourd'hui », « Hier », sinon « Lundi 30 novembre » (ou « 30 nov. » en version courte). */
export function jourRelatif(d: DateISO, auj: DateISO, court = false): string {
  const ecart = ecartJours(d, auj);
  if (ecart === 0) return "Aujourd'hui";
  if (ecart === 1) return "Hier";
  return court ? dateCourte(d) : majuscule(dateLongue(d));
}
