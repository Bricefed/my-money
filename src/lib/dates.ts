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

/** « 2026-11 » → « Novembre 2026 » */
export function libelleMois(mois: Mois): string {
  const [annee, m] = mois.split("-").map(Number);
  const texte = new Date(annee, m - 1, 1).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}
