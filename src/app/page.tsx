"use client";

import Link from "next/link";
import { Calendrier } from "@/components/Calendrier";
import { GrosMontant } from "@/components/Montant";
import { useDonnees } from "@/components/useDonnees";
import { aujourdhui, dateCourte } from "@/lib/dates";
import { euros } from "@/lib/money";
import {
  budgetDuJour,
  dansPeriode,
  datePrelevement,
  disponible,
  joursRestants,
  periodeDe,
  periodePrecedente,
} from "@/lib/periode";

export default function Accueil() {
  const donnees = useDonnees();
  if (!donnees) return null;
  const { reglages, frais, depenses } = donnees;
  const { paye, jourPaye } = reglages;

  if (!paye || !jourPaye) {
    return (
      <div className="flex flex-1 flex-col justify-center gap-6">
        <h1 className="text-[34px] leading-tight font-semibold tracking-tight">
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
  const dispo = disponible(paye, frais, depenses, p);
  const jours = joursRestants(p, auj);

  // Bénéfice de la période précédente, si l'app servait déjà.
  const pp = periodePrecedente(p, jourPaye);
  const benefice = depenses.some((d) => dansPeriode(d.date, pp)) ? disponible(paye, frais, depenses, pp) : null;

  // 5 dernières opérations : dépenses et prélèvements déjà passés.
  const prelevements = [pp, p].flatMap((per) =>
    frais.map((f) => ({ cle: `f-${f.id}-${per.debut}`, date: datePrelevement(f, per), libelle: f.nom, montant: f.montant, prelevement: true, ordre: 0 })),
  );
  const operations = [
    ...depenses.map((d) => ({ cle: `d-${d.id}`, date: d.date, libelle: d.libelle, montant: d.montant, prelevement: false, ordre: d.id ?? 0 })),
    ...prelevements.filter((o) => o.date <= auj),
  ]
    .sort((a, b) => b.date.localeCompare(a.date) || b.ordre - a.ordre)
    .slice(0, 5);

  return (
    <div className="flex flex-col gap-10">
      <section className="pt-6">
        <p className="etiquette">Reste jusqu&apos;à la paye du {dateCourte(p.prochainePaye)}</p>
        <GrosMontant centimes={dispo} className={`mt-1 block text-[64px] leading-none ${dispo < 0 ? "text-over" : ""}`} />
        <dl className="mt-8 grid grid-cols-2 gap-4">
          <div>
            <dt className="etiquette">Budget du jour</dt>
            <dd className="num mt-1 text-[24px] font-semibold tracking-tight">{euros(budgetDuJour(dispo, jours))}</dd>
          </div>
          <div>
            <dt className="etiquette">Jours restants</dt>
            <dd className="num mt-1 text-[24px] font-semibold tracking-tight">{jours}</dd>
          </div>
        </dl>
      </section>

      <section aria-label="Calendrier de la période">
        <Calendrier periode={p} aujourdhui={auj} joursDepense={new Set(depenses.filter((d) => dansPeriode(d.date, p)).map((d) => d.date))} />
      </section>

      <section>
        <h2 className="etiquette mb-2">Dernières opérations</h2>
        {operations.length === 0 ? (
          <p className="py-3 text-[15px] text-faint">Aucune opération pour l&apos;instant.</p>
        ) : (
          <ul className="divide-y divide-line">
            {operations.map((o) => (
              <li key={o.cle} className="flex items-center gap-3 py-3.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[16px]">{o.libelle}</p>
                  <p className="text-[13px] text-muted">
                    {dateCourte(o.date)}
                    {o.prelevement && " · prélèvement"}
                  </p>
                </div>
                <span className="num text-[16px] font-medium">−{euros(o.montant)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {benefice !== null && (
        <p className="text-[14px] text-muted">
          Période précédente :{" "}
          <span className={`num font-semibold ${benefice < 0 ? "text-over" : "text-fg"}`}>
            {benefice < 0 ? `${euros(-benefice)} de dépassement` : `${euros(benefice)} de bénéfice`}
          </span>
        </p>
      )}
    </div>
  );
}
