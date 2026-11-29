import type { DateISO, Mois } from "./db";

const deux = (n: number) => String(n).padStart(2, "0");

/** Date locale du jour (pas UTC) au format « AAAA-MM-JJ ». */
export function aujourdhui(maintenant = new Date()): DateISO {
  return `${maintenant.getFullYear()}-${deux(maintenant.getMonth() + 1)}-${deux(maintenant.getDate())}`;
}

/** « 2026-11-14 » → « 2026-11 » */
export function moisDe(date: DateISO): Mois {
  return date.slice(0, 7);
}

export function moisCourant(): Mois {
  return moisDe(aujourdhui());
}

const enDate = (d: DateISO) => new Date(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));
const majuscule = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** « 2026-11-14 » → « Samedi 14 novembre 2026 » */
export function dateLongue(d: DateISO): string {
  return majuscule(enDate(d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }));
}

/** « 2026-11-14 » → « sam. » */
export function jourCourt(d: DateISO): string {
  return enDate(d).toLocaleDateString("fr-FR", { weekday: "short" });
}

/** « 2026-11-02 » → « 2 nov. » */
export function dateCourte(d: DateISO): string {
  return enDate(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

/** Nombre de jours entre deux dates (b − a). */
export function ecartJours(a: DateISO, b: DateISO): number {
  return Math.round((enDate(b).getTime() - enDate(a).getTime()) / 86_400_000);
}

/** Décale un mois : (« 2026-11 », −1) → « 2026-10 » */
export function decalerMois(mois: Mois, n: number): Mois {
  const [a, m] = mois.split("-").map(Number);
  const d = new Date(a, m - 1 + n, 1);
  return `${d.getFullYear()}-${deux(d.getMonth() + 1)}`;
}

/** « 2026-11 » → « Novembre 2026 » */
export function libelleMois(mois: Mois): string {
  const [annee, m] = mois.split("-").map(Number);
  const texte = new Date(annee, m - 1, 1).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}
