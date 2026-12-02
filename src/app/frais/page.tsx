"use client";

import { useState } from "react";
import { Balayable } from "@/components/Balayable";
import { FeuilleAjoutFrais, FeuilleFrais, useSuppression } from "@/components/Edition";
import { Ligne } from "@/components/Ligne";
import { GrosMontant } from "@/components/Montant";
import { BoutonPlus, EnTetePage, Segments, TitreSection } from "@/components/ui";
import { useDonnees } from "@/components/useDonnees";
import type { FraisFixe } from "@/lib/db";
import { aujourdhui, dateCourte } from "@/lib/dates";
import { euros, eurosCourt } from "@/lib/money";
import { datePrelevement, periodeDe, somme } from "@/lib/periode";
import { treemap } from "@/lib/treemap";

// Proportions du treemap (largeur × hauteur) : plus haut que large, les petits frais se rangent en bandes lisibles.
const L = 100;
const H = 120;

export default function FraisFixes() {
  const donnees = useDonnees();
  const supprimer = useSuppression();
  const [vue, setVue] = useState<"carres" | "liste">("carres");
  const [choisiId, setChoisiId] = useState<string | null>(null);
  const [edition, setEdition] = useState<FraisFixe | null>(null);
  const [ajout, setAjout] = useState(false);
  if (!donnees) return null;

  const { frais, reglages } = donnees;
  const auj = aujourdhui();
  const p = periodeDe(reglages.jourPaye ?? 1, auj);
  const date = (f: FraisFixe) => datePrelevement(f, p);
  const parDate = [...frais].sort((a, b) => date(a).localeCompare(date(b)));
  const preleves = parDate.filter((f) => date(f) <= auj);
  const aVenir = parDate.filter((f) => date(f) > auj);
  const total = somme(frais);
  const choisi = frais.find((f) => f.id === choisiId);
  const cases = treemap(frais, (f) => f.montant, L, H);

  const groupe = (titre: string, liste: FraisFixe[]) =>
    liste.length > 0 && (
      <section>
        <TitreSection titre={titre}>
          <span className="num text-[14px] text-muted">{euros(somme(liste))}</span>
        </TitreSection>
        <ul className="carte divide-y divide-line overflow-hidden">
          {liste.map((f) => (
            <li key={f.id}>
              <Balayable onSupprimer={() => supprimer.frais(f.id)}>
                <Ligne
                  titre={f.nom}
                  sousTitre={`${date(f) <= auj ? "Prélevé le" : "Prévu le"} ${dateCourte(date(f))}`}
                  montant={f.montant}
                  negatif={false}
                  onClick={() => setEdition(f)}
                />
              </Balayable>
            </li>
          ))}
        </ul>
      </section>
    );

  return (
    <div className="flex flex-col gap-6">
      <EnTetePage titre="Frais fixes">
        <BoutonPlus libelle="Ajouter un frais fixe" onClick={() => setAjout(true)} />
      </EnTetePage>

      {frais.length === 0 ? (
        <div className="carte flex flex-col gap-4 p-5">
          <p className="text-[15px] text-muted">Aucun frais fixe pour l&apos;instant : loyer, électricité, abonnements…</p>
          <button type="button" className="bouton" onClick={() => setAjout(true)}>
            Ajouter un frais fixe
          </button>
        </div>
      ) : (
        <>
          {/* Total et avancement des prélèvements de la période */}
          <section className="carte p-5">
            <p className="etiquette">Total par mois</p>
            <GrosMontant centimes={total} className="block text-[44px] leading-none" />
            <div className="mt-4 flex h-1.5 overflow-hidden rounded-full bg-surface">
              <div className="h-full bg-fg" style={{ width: `${(somme(preleves) / total) * 100}%` }} />
            </div>
            <div className="mt-2 flex justify-between text-[14px]">
              <span className="text-muted">
                Déjà prélevé <span className="num font-medium text-fg">{euros(somme(preleves))}</span>
              </span>
              <span className="text-muted">
                À venir <span className="num font-medium text-fg">{euros(somme(aVenir))}</span>
              </span>
            </div>
          </section>

          <Segments
            libelle="Affichage"
            options={[
              ["carres", "Carrés"],
              ["liste", "Liste"],
            ]}
            valeur={vue}
            onChange={setVue}
          />

          {vue === "liste" ? (
            <>
              {groupe("À venir", aVenir)}
              {groupe("Déjà prélevés", preleves)}
              <p className="text-center text-[13px] text-faint">Glisse un frais vers la gauche pour le supprimer.</p>
            </>
          ) : (
            <>
              <div className="relative w-full" style={{ aspectRatio: `${L} / ${H}` }}>
                {cases.map((c, rang) => {
                  // Du plus foncé (plus gros frais) au plus clair.
                  const intensite = Math.round(88 - (rang / Math.max(1, cases.length - 1)) * 72);
                  const actif = c.element.id === choisiId;
                  const assezGrand = c.l > 17 && c.h > 10;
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
                        className="flex h-full w-full flex-col items-start justify-end overflow-hidden rounded-[12px] p-2.5 text-left transition-transform active:scale-[.97]"
                        style={{
                          background: actif ? "var(--accent)" : `color-mix(in srgb, var(--fg) ${intensite}%, var(--card))`,
                          color: actif || intensite > 45 ? "var(--card)" : "var(--fg)",
                        }}
                      >
                        {assezGrand && (
                          <>
                            <span className="w-full truncate text-[13px] leading-tight font-semibold">{c.element.nom}</span>
                            <span className="num text-[12px] leading-tight opacity-75">{eurosCourt(c.element.montant)}</span>
                          </>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div aria-live="polite">
                {choisi ? (
                  <div className="carte animate-fondu flex items-end justify-between gap-4 p-5">
                    <div className="min-w-0">
                      <p className="truncate text-[17px] font-semibold">{choisi.nom}</p>
                      <p className="num mt-0.5 text-[28px] font-semibold tracking-tight">{euros(choisi.montant)}</p>
                      <p className="text-[14px] text-muted">
                        {date(choisi) <= auj ? "Prélevé le" : "Prélèvement prévu le"} {dateCourte(date(choisi))} · {Math.round((choisi.montant / total) * 100)}
                        {" "}% du total
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEdition(choisi)}
                      className="min-h-11 rounded-full bg-surface px-4 text-[14px] font-semibold active:scale-95"
                    >
                      Modifier
                    </button>
                  </div>
                ) : (
                  <p className="text-center text-[13px] text-faint">Touche un carré pour voir le détail.</p>
                )}
              </div>
            </>
          )}
        </>
      )}

      {edition && <FeuilleFrais key={edition.id} frais={edition} onFermer={() => setEdition(null)} />}
      {ajout && <FeuilleAjoutFrais onFermer={() => setAjout(false)} />}
    </div>
  );
}
