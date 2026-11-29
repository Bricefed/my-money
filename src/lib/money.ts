import type { Centimes } from "./db";

const formatEuros = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
});

/** 132500 → « 1 325,00 € » */
export function euros(centimes: Centimes): string {
  return formatEuros.format(centimes / 100);
}

const formatEurosRond = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

/** Format compact pour les tableaux : 26000 → « 260 € », 24860 → « 248,60 € ». */
export function eurosCourt(centimes: Centimes): string {
  return centimes % 100 === 0 ? formatEurosRond.format(centimes / 100) : euros(centimes);
}

/** Avec signe : 1140 → « +11,40 € », −840 → « −8,40 € », 0 → « 0 € ». */
export function eurosSigne(centimes: Centimes): string {
  if (centimes === 0) return "0 €";
  return `${centimes > 0 ? "+" : "−"}${eurosCourt(Math.abs(centimes))}`;
}

/** Montant en euros (nombre décimal, ex. 32.99) → centimes entiers (3299). */
export function versCentimes(montantEuros: number): Centimes {
  return Math.round(montantEuros * 100);
}

/** Centimes → texte pour un champ de saisie : 190000 → « 1900 », 3299 → « 32,99 ». */
export function montantPourSaisie(centimes: Centimes): string {
  return centimes % 100 === 0 ? String(centimes / 100) : (centimes / 100).toFixed(2).replace(".", ",");
}

/** Texte saisi (« 1 325,5 », « 32.99 ») → centimes, ou null si illisible. */
export function lireMontant(texte: string): Centimes | null {
  const propre = texte.replace(/[\s  €]/g, "").replace(",", ".");
  if (!/^-?\d+(\.\d{0,2})?$/.test(propre)) return null;
  return versCentimes(Number(propre));
}
