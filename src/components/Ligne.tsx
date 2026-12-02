import { ChevronRight } from "lucide-react";
import type { Centimes } from "@/lib/db";
import { euros } from "@/lib/money";

/** Ligne de liste : titre, sous-titre gris, montant à droite. Avec onClick, elle devient un bouton. */
export function Ligne({
  titre,
  sousTitre,
  montant,
  negatif = true,
  onClick,
}: {
  titre: string;
  sousTitre?: React.ReactNode;
  montant: Centimes;
  negatif?: boolean;
  onClick?: () => void;
}) {
  const contenu = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[16px]">{titre}</span>
        {sousTitre && <span className="block truncate text-[13px] text-muted">{sousTitre}</span>}
      </span>
      <span className="num text-[16px] font-medium whitespace-nowrap">
        {negatif ? "−" : ""}
        {euros(montant)}
      </span>
      {onClick && <ChevronRight size={18} className="-mr-1 flex-none text-faint" aria-hidden="true" />}
    </>
  );
  const classe = "flex min-h-[60px] w-full items-center gap-3 px-4 py-2.5 text-left";
  return onClick ? (
    <button type="button" onClick={onClick} className={`${classe} active:bg-surface`}>
      {contenu}
    </button>
  ) : (
    <div className={classe}>{contenu}</div>
  );
}

/** Bloc blanc contenant des lignes séparées par un trait fin. */
export function ListeCarte({ children }: { children: React.ReactNode }) {
  return <ul className="carte divide-y divide-line overflow-hidden">{children}</ul>;
}
