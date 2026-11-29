/** Barre de progression arrondie (ratio 0 → 1, plafonnée à 100 %). */
export function Barre({ ratio, couleur, hauteur = 8, className = "" }: { ratio: number; couleur: string; hauteur?: number; className?: string }) {
  return (
    <span className={`block w-full overflow-hidden rounded-full bg-line ${className}`} style={{ height: hauteur }}>
      <span
        className="block h-full rounded-full transition-[width] duration-500 ease-out"
        style={{ width: `${Math.min(1, Math.max(0, ratio)) * 100}%`, background: couleur }}
      />
    </span>
  );
}
