"use client";

import { useState } from "react";
import Link from "next/link";
import { LayoutGrid, List } from "lucide-react";
import { FeuilleFrais } from "@/components/Edition";
import { GrosMontant } from "@/components/Montant";
import { useDonnees } from "@/components/useDonnees";
import type { FraisFixe } from "@/lib/db";
import { euros, eurosCourt } from "@/lib/money";
import { somme } from "@/lib/periode";
import { treemap } from "@/lib/treemap";

// Proportions du treemap (largeur × hauteur) : un peu plus haut que large.
const L = 100;
const H = 115;

export default function FraisFixes() {
  const donnees = useDonnees();
  const [vueListe, setVueListe] = useState(false);
  const [choisiId, setChoisiId] = useState<string | null>(null);
  const [edition, setEdition] = useState<FraisFixe | null>(null);
  if (!donnees) return null;

  const frais = donnees.frais;
  const total = somme(frais);
  const choisi = frais.find((f) => f.id === choisiId);
  const cases = treemap(frais, (f) => f.montant, L, H);

  return (
    <div className="flex flex-col gap-8">
      <header className="flex items-start justify-between pt-6">
        <div>
          <p className="etiquette">Frais fixes par mois</p>
          <GrosMontant centimes={total} className="mt-1 block text-[48px] leading-none" />
        </div>
        {frais.length > 0 && (
          <button
            type="button"
            onClick={() => setVueListe(!vueListe)}
            aria-label={vueListe ? "Afficher en carrés" : "Afficher en liste"}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-surface active:scale-95"
          >
            {vueListe ? <LayoutGrid size={20} aria-hidden="true" /> : <List size={20} aria-hidden="true" />}
          </button>
        )}
      </header>

      {frais.length === 0 ? (
        <p className="text-[15px] text-muted">
          Aucun frais fixe.{" "}
          <Link href="/ajout/?type=frais" className="font-semibold text-fg underline underline-offset-4">
            En ajouter un
          </Link>
        </p>
      ) : vueListe ? (
        <ul className="divide-y divide-line">
          {[...frais]
            .sort((a, b) => a.jour - b.jour)
            .map((f) => (
              <li key={f.id}>
                <button type="button" onClick={() => setEdition(f)} className="flex w-full items-center gap-3 py-3.5 text-left">
                  <span className="min-w-0 flex-1 truncate text-[16px]">{f.nom}</span>
                  <span className="num text-[13px] text-muted">le {f.jour}</span>
                  <span className="num w-24 text-right text-[16px] font-medium">{euros(f.montant)}</span>
                </button>
              </li>
            ))}
        </ul>
      ) : (
        <>
          <div className="relative w-full" style={{ aspectRatio: `${L} / ${H}` }}>
            {cases.map((c, rang) => {
              // Du plus foncé (plus gros frais) au plus clair.
              const intensite = Math.round(88 - (rang / Math.max(1, cases.length - 1)) * 76);
              const actif = c.element.id === choisiId;
              const assezGrand = c.l > 17 && c.h > 9;
              return (
                <button
                  key={c.element.id}
                  type="button"
                  onClick={() => setChoisiId(actif ? null : c.element.id)}
                  aria-pressed={actif}
                  aria-label={`${c.element.nom}, ${euros(c.element.montant)}`}
                  className="absolute p-[2px]"
                  style={{ left: `${(c.x / L) * 100}%`, top: `${(c.y / H) * 100}%`, width: `${(c.l / L) * 100}%`, height: `${(c.h / H) * 100}%` }}
                >
                  <span
                    className={`flex h-full w-full flex-col items-start justify-end overflow-hidden rounded-[10px] p-2 text-left transition-transform active:scale-[.97] ${
                      actif ? "ring-2 ring-accent ring-offset-2 ring-offset-bg" : ""
                    }`}
                    style={{
                      background: actif ? "var(--accent)" : `color-mix(in srgb, var(--fg) ${intensite}%, var(--bg))`,
                      color: actif || intensite > 45 ? "var(--bg)" : "var(--fg)",
                    }}
                  >
                    {assezGrand && (
                      <>
                        <span className="w-full truncate text-[12px] leading-tight font-medium">{c.element.nom}</span>
                        <span className="num text-[12px] leading-tight opacity-70">{eurosCourt(c.element.montant)}</span>
                      </>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div aria-live="polite" className="min-h-[92px]">
            {choisi ? (
              <div className="flex items-end justify-between gap-4">
                <div className="min-w-0">
                  <p className="truncate text-[18px] font-semibold">{choisi.nom}</p>
                  <p className="num mt-0.5 text-[28px] font-semibold tracking-tight">{euros(choisi.montant)}</p>
                  <p className="text-[14px] text-muted">
                    Prélevé le {choisi.jour} de chaque mois · {Math.round((choisi.montant / total) * 100)}{"\u00a0"}%
                  </p>
                </div>
                <button type="button" onClick={() => setEdition(choisi)} className="min-h-11 rounded-full bg-surface px-4 text-[14px] font-semibold active:scale-95">
                  Modifier
                </button>
              </div>
            ) : (
              <p className="text-[14px] text-faint">Touche un carré pour voir le détail.</p>
            )}
          </div>
        </>
      )}

      {edition && <FeuilleFrais key={edition.id} frais={edition} onFermer={() => setEdition(null)} />}
    </div>
  );
}
