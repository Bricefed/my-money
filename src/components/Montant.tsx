import type { Centimes } from "@/lib/db";

const format = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });

/** Gros montant : partie entière en grand, centimes et « € » plus petits. */
export function GrosMontant({ centimes, className = "" }: { centimes: Centimes; className?: string }) {
  const parties = format.formatToParts(centimes / 100);
  const coupure = parties.findIndex((p) => p.type === "decimal");
  const texte = (debut: number, fin?: number) =>
    parties
      .slice(debut, fin)
      .map((p) => p.value)
      .join("");
  return (
    <span className={`num font-semibold tracking-[-0.04em] ${className}`}>
      {texte(0, coupure)}
      <span className="text-[0.42em] tracking-normal">{texte(coupure)}</span>
    </span>
  );
}
