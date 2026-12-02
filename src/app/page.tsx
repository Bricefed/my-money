"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Calendrier } from "@/components/Calendrier";
import { FeuilleDepense } from "@/components/Edition";
import { Ligne, ListeCarte } from "@/components/Ligne";
import { GrosMontant } from "@/components/Montant";
import { TitreSection } from "@/components/ui";
import { useDonnees } from "@/components/useDonnees";
import type { Depense } from "@/lib/db";
import { aujourdhui, dateCourte, dateLongue, jourRelatif } from "@/lib/dates";
import { euros } from "@/lib/money";
import {
  budgetDuJour,
  dansPeriode,
  disponible,
  joursRestants,
  operationDepense,
  periodeDe,
  periodePrecedente,
  plusRecenteDabord,
  prelevements,
  somme,
  type Operation,
} from "@/lib/periode";

export default function Accueil() {
  const donnees = useDonnees();
  const [detail, setDetail] = useState(false);
  const [jourChoisi, setJourChoisi] = useState<string | null>(null);
  const [edition, setEdition] = useState<Depense | null>(null);
  if (!donnees) return null;
  const { reglages, frais, depenses } = donnees;
  const { paye, jourPaye } = reglages;

  if (!paye || !jourPaye) {
    return (
      <div className="flex flex-1 flex-col justify-center gap-6 px-2">
        <h1 className="titre">
          Combien te reste-t-il
          <br />
          jusqu&apos;à la paye ?
        </h1>
        <p className="text-[16px] text-muted">Indique d&apos;abord le montant et le jour de ta paye.</p>
        <Link href="/ajout/#paye" className="bouton">
          Indiquer ma paye
        </Link>
      </div>
    );
  }

  const auj = aujourdhui();
  const p = periodeDe(jourPaye, auj);
  const depensesPeriode = depenses.filter((d) => dansPeriode(d.date, p));
  const dispo = disponible(paye, frais, depenses, p);
  const jours = joursRestants(p, auj);

  // Budget du jour calculé au début de la journée : une dépense d'aujourd'hui
  // le consomme au lieu de le faire baisser.
  const depenseAuj = somme(depenses.filter((d) => d.date === auj));
  const budgetJour = budgetDuJour(dispo + depenseAuj, jours);
  const resteAuj = budgetJour - depenseAuj;

  // Bénéfice de la période précédente, si l'app servait déjà.
  const pp = periodePrecedente(p, jourPaye);
  const benefice = depenses.some((d) => dansPeriode(d.date, pp)) ? disponible(paye, frais, depenses, pp) : null;

  // Dépenses et prélèvements (période précédente, en cours, et la prochaine paye pour le calendrier).
  const toutes: Operation[] = [
    ...depenses.map(operationDepense),
    ...prelevements(frais, pp),
    ...prelevements(frais, p),
    ...prelevements(frais, periodeDe(jourPaye, p.prochainePaye)).filter((o) => o.date === p.prochainePaye),
  ].sort(plusRecenteDabord);
  const dernieres = toutes.filter((o) => o.date <= auj).slice(0, 5);
  const duJour = jourChoisi ? toutes.filter((o) => o.date === jourChoisi) : [];

  const ligne = (o: Operation, avecDate: boolean) => (
    <li key={o.cle}>
      <Ligne
        titre={o.libelle}
        sousTitre={[avecDate && jourRelatif(o.date, auj, true), o.frais && (o.date > auj ? "Prélèvement prévu" : "Prélèvement")].filter(Boolean).join(" · ")}
        montant={o.montant}
        onClick={o.depense ? () => setEdition(o.depense!) : undefined}
      />
    </li>
  );

  return (
    <div className="flex flex-col gap-7">
      {/* Bloc principal */}
      <section className="flex flex-col gap-2 pt-3">
        <h1 className="sr-only">Accueil</h1>
        <p className="px-1 text-[15px] font-medium text-muted first-letter:uppercase">{dateLongue(auj)}</p>
        <div className="carte p-5">
          <button type="button" onClick={() => setDetail(!detail)} aria-expanded={detail} className="w-full text-left">
            <span className="etiquette flex items-center gap-1">
              Reste jusqu&apos;à la paye du {dateCourte(p.prochainePaye)}
              <ChevronDown size={15} aria-hidden="true" className={`transition-transform ${detail ? "rotate-180" : ""}`} />
            </span>
            <GrosMontant centimes={dispo} className={`mt-1 block text-[56px] leading-none ${dispo < 0 ? "text-over" : ""}`} />
          </button>

          {detail && (
            <dl className="animate-fondu mt-4 flex flex-col gap-1.5 border-t border-line pt-4 text-[15px]">
              {(
                [
                  ["Paye", paye, ""],
                  ["Frais fixes", somme(frais), "−"],
                  ["Dépenses de la période", somme(depensesPeriode), "−"],
                ] as const
              ).map(([texte, montant, signe]) => (
                <div key={texte} className="flex justify-between">
                  <dt className="text-muted">{texte}</dt>
                  <dd className="num">
                    {signe}
                    {euros(montant)}
                  </dd>
                </div>
              ))}
              <div className="mt-1 flex justify-between border-t border-line pt-2 font-semibold">
                <dt>Disponible</dt>
                <dd className="num">{euros(dispo)}</dd>
              </div>
            </dl>
          )}

          <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4">
            <div>
              <dt className="etiquette">Budget du jour</dt>
              <dd className="num mt-0.5 text-[22px] font-semibold tracking-tight">{euros(budgetJour)}</dd>
            </div>
            <div>
              <dt className="etiquette">Jours restants</dt>
              <dd className="num mt-0.5 text-[22px] font-semibold tracking-tight">{jours}</dd>
            </div>
          </dl>

          {/* Dépensé aujourd'hui */}
          <div className="mt-4">
            <div className="h-1.5 overflow-hidden rounded-full bg-surface">
              <div
                className={`h-full rounded-full ${resteAuj < 0 ? "bg-over" : "bg-fg"}`}
                style={{ width: `${budgetJour > 0 ? Math.min(100, (depenseAuj / budgetJour) * 100) : depenseAuj > 0 ? 100 : 0}%` }}
              />
            </div>
            <p className="mt-2 text-[14px] text-muted">
              Aujourd&apos;hui : <span className="num font-medium text-fg">{euros(depenseAuj)}</span> dépensés
              {resteAuj >= 0 ? (
                <>
                  , reste <span className="num font-medium text-fg">{euros(resteAuj)}</span>
                </>
              ) : (
                <>
                  , <span className="num font-medium text-over">{euros(-resteAuj)} de trop</span>
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      <section aria-label="Calendrier de la période">
        <TitreSection titre="Période">
          <span className="text-[14px] text-muted">
            {dateCourte(p.debut)} → {dateCourte(p.fin)}
          </span>
        </TitreSection>
        <div className="carte p-4">
          <Calendrier
            periode={p}
            aujourdhui={auj}
            joursDepense={new Set(depensesPeriode.map((d) => d.date))}
            joursPrelevement={new Set(toutes.filter((o) => o.frais).map((o) => o.date))}
            selection={jourChoisi}
            onChoisir={setJourChoisi}
          />
          {jourChoisi ? (
            <div className="animate-fondu -mx-4 mt-4 border-t border-line">
              <p className="px-4 pt-3 text-[14px] font-semibold">{jourRelatif(jourChoisi, auj)}</p>
              {duJour.length === 0 ? (
                <p className="px-4 pt-1 pb-1 text-[14px] text-muted">Aucune opération ce jour-là.</p>
              ) : (
                <ul className="-mb-4 divide-y divide-line">{duJour.map((o) => ligne(o, false))}</ul>
              )}
            </div>
          ) : (
            <p className="mt-3 text-center text-[13px] text-faint">Touche un jour pour voir ses opérations.</p>
          )}
        </div>
      </section>

      <section>
        <TitreSection titre="Dernières opérations">
          <Link href="/depenses/" className="text-[15px] font-medium text-accent">
            Tout voir
          </Link>
        </TitreSection>
        {dernieres.length === 0 ? (
          <p className="carte p-4 text-[15px] text-muted">Aucune opération pour l&apos;instant.</p>
        ) : (
          <ListeCarte>{dernieres.map((o) => ligne(o, true))}</ListeCarte>
        )}
      </section>

      {benefice !== null && (
        <p className="px-1 text-[14px] text-muted">
          Période précédente :{" "}
          <span className={`num font-semibold ${benefice < 0 ? "text-over" : "text-fg"}`}>
            {benefice < 0 ? `${euros(-benefice)} de dépassement` : `${euros(benefice)} de bénéfice`}
          </span>
        </p>
      )}

      {edition && <FeuilleDepense key={edition.id} depense={edition} onFermer={() => setEdition(null)} />}
    </div>
  );
}
