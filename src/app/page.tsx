"use client";

// Écran 01 « Tableau de bord ».
import { useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowLeftRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Landmark,
  RefreshCw,
  Settings,
  TriangleExclamationPoint,
  Upload,
  Wallet,
  X,
} from "lucide-react";
import { useActions } from "@/components/Actions";
import { Barre } from "@/components/Barre";
import { transfertPourDepassement } from "@/components/DeplacerArgent";
import { Bulle, classesBouton } from "@/components/ui";
import {
  COULEURS_JAUGE,
  etatsEnveloppes,
  jauge,
  joursDansMois,
  joursRestants,
  parJour,
  parSemaine,
  pourcent,
  resteAVivre,
} from "@/lib/calculs";
import { aujourdhui, dateCourte, dateLongue, decalerMois, ecartJours, libelleMois, moisDe } from "@/lib/dates";
import { db, type Mois } from "@/lib/db";
import { depensesDuMois } from "@/lib/depenses";
import { iconeCharge, iconeEnveloppe } from "@/lib/icones";
import { euros } from "@/lib/money";

const CLE_MASQUER = "mm-masquer-montants";
const lireMasquer = () => {
  try {
    return localStorage.getItem(CLE_MASQUER) === "1";
  } catch {
    return false;
  }
};

export default function Accueil() {
  const jour = aujourdhui();
  const moisEnCours = moisDe(jour);
  const [mois, setMois] = useState<Mois>(moisEnCours);
  const [masquer, setMasquer] = useState(lireMasquer);
  const [alerteMasquee, setAlerteMasquee] = useState(false);
  const { ouvrirTransfert } = useActions();

  const donnees = useLiveQuery(async () => {
    const [enveloppes, depenses, charges, reglages, premiere] = await Promise.all([
      db.enveloppes.orderBy("ordre").toArray(),
      depensesDuMois(mois),
      db.chargesFixes.orderBy("jour").toArray(),
      db.reglages.get("app"),
      db.depenses.orderBy("date").first(),
    ]);
    // Premier mois consultable : le plus ancien mois avec un budget ou une dépense.
    const moisConnus = enveloppes.flatMap((e) => Object.keys(e.budgets));
    if (premiere) moisConnus.push(moisDe(premiere.date));
    const premierMois = moisConnus.sort()[0] ?? moisEnCours;
    return { etats: etatsEnveloppes(enveloppes, depenses, mois), charges, reglages, premierMois };
  }, [mois]);

  if (!donnees) return null;
  const { etats, charges, reglages, premierMois } = donnees;

  const totalBudget = etats.reduce((s, e) => s + e.budget, 0);
  const totalDepense = etats.reduce((s, e) => s + e.depense, 0);
  const reste = resteAVivre(totalBudget, totalDepense);
  const jours = joursRestants(jour);
  const quotidien = parJour(reste, jours);
  const ratioGlobal = totalBudget > 0 ? totalDepense / totalBudget : 0;
  const jaugeGlobale = jauge(totalDepense, totalBudget);
  const depassements = etats.filter((e) => e.reste < 0);
  const statut = mois === moisEnCours ? "en cours" : mois < moisEnCours ? "passe" : "futur";
  const montant = (c: number) => (masquer ? "•••• €" : euros(c));

  const basculerMasquer = () => {
    setMasquer((m) => {
      try {
        localStorage.setItem(CLE_MASQUER, m ? "0" : "1");
      } catch {}
      return !m;
    });
  };

  // Rappel d'import : jamais importé, ou dernier import il y a plus de 7 jours.
  const joursDepuisImport = reglages?.dernierImport ? ecartJours(reglages.dernierImport, jour) : null;
  const rappelImport = joursDepuisImport === null || joursDepuisImport > 7;

  const prochains = charges.filter((c) => c.jour > Number(jour.slice(8, 10)) && c.jour <= joursDansMois(moisEnCours)).slice(0, 3);
  const [entier, decimales] = splitMontant(montant(reste));
  const nomMois = libelleMois(mois).split(" ")[0].toLowerCase();

  return (
    <section className="flex flex-col gap-3.5">
      <header className="flex items-center gap-3">
        <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-accent text-white">
          <Wallet size={22} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-[17px] font-semibold tracking-tight">Bonjour !</h1>
          <p className="text-[13px] font-medium text-muted">{dateLongue(jour)}</p>
        </div>
        <BoutonRond href="/import/" label="Importer un relevé bancaire">
          <Upload size={18} aria-hidden="true" />
        </BoutonRond>
        <BoutonRond href="/reglages/" label="Réglages">
          <Settings size={18} aria-hidden="true" />
        </BoutonRond>
      </header>

      <div className="hero px-[18px] pt-4 pb-[18px]">
        <div className="flex items-center justify-between">
          <div className="glass flex h-[34px] items-center rounded-full">
            <button
              type="button"
              aria-label="Mois précédent"
              disabled={mois <= premierMois}
              onClick={() => setMois(decalerMois(mois, -1))}
              className="flex h-[34px] w-[34px] items-center justify-center disabled:opacity-35"
            >
              <ChevronLeft size={15} aria-hidden="true" />
            </button>
            <span className="min-w-[104px] text-center text-[13px] font-medium">{libelleMois(mois)}</span>
            <button
              type="button"
              aria-label="Mois suivant"
              disabled={mois >= decalerMois(moisEnCours, 1)}
              onClick={() => setMois(decalerMois(mois, 1))}
              className="flex h-[34px] w-[34px] items-center justify-center disabled:opacity-35"
            >
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </div>
          <span className="text-xs font-medium opacity-75">
            {statut === "en cours" ? "Mois en cours" : statut === "passe" ? "Clôturé" : "À venir"}
          </span>
        </div>

        {statut === "en cours" && (
          <>
            <p className="mt-[18px] text-sm opacity-80">Reste à vivre</p>
            <div className="mt-0.5 flex items-center gap-2.5">
              <p className="num text-[44px] leading-[1.1] font-semibold tracking-[-.035em]">
                {entier}
                <span className="opacity-55">{decimales}</span>
              </p>
              <button
                type="button"
                onClick={basculerMasquer}
                aria-label={masquer ? "Afficher les montants" : "Masquer les montants"}
                className="flex h-10 w-10 items-center justify-center opacity-75"
              >
                {masquer ? <Eye size={22} strokeWidth={1.75} aria-hidden="true" /> : <EyeOff size={22} strokeWidth={1.75} aria-hidden="true" />}
              </button>
            </div>
            <div className="mt-4 mb-3.5 h-px bg-white/15" />
            <div className="grid grid-cols-[minmax(0,.8fr)_minmax(0,1fr)_minmax(0,1fr)] gap-2.5">
              <Indicateur titre="Jours restants">
                {jours}
                <span className="text-[13px] opacity-55"> / {joursDansMois(mois)}</span>
              </Indicateur>
              <Indicateur titre="Par jour" separe>
                {montant(quotidien)}
              </Indicateur>
              <Indicateur titre="Par semaine" separe>
                {montant(parSemaine(quotidien))}
              </Indicateur>
            </div>
            <p className="mt-2.5 text-[11.5px] opacity-60">
              Reste à vivre divisé par {jours > 1 ? `les ${jours} jours restants` : "le dernier jour du mois"}
            </p>
          </>
        )}

        {statut === "passe" && (
          <>
            <p className="mt-[18px] text-sm opacity-80">{reste >= 0 ? `Économisé en ${nomMois}` : `Dépassement en ${nomMois}`}</p>
            <p className="num mt-0.5 text-[44px] leading-[1.1] font-semibold tracking-[-.035em]">{montant(Math.abs(reste))}</p>
            <p className="mt-2.5 text-[13.5px] leading-snug opacity-80">
              {montant(totalDepense)} dépensés sur {montant(totalBudget)} prévus.
            </p>
          </>
        )}

        {statut === "futur" && (
          <>
            <p className="mt-[18px] text-sm opacity-80">{totalBudget > 0 ? "Budget prévu" : "Pas encore de budget"}</p>
            <p className="mt-1 text-[26px] leading-tight font-semibold tracking-tight">
              {libelleMois(mois).split(" ")[0]} commence dans {ecartJours(jour, `${mois}-01`)} jour
              {ecartJours(jour, `${mois}-01`) > 1 ? "s" : ""}
            </p>
          </>
        )}
      </div>

      {statut === "passe" && (
        <Link href={`/bilan/?mois=${mois}`} className={classesBouton.principal}>
          Voir le bilan de {nomMois}
        </Link>
      )}
      {statut === "futur" && (
        <>
          <div className="card p-4 text-sm leading-normal text-muted">
            Prépare-le dès maintenant en reprenant les enveloppes de ce mois, puis ajuste ce qui change.
          </div>
          <Link href={`/budget/?mois=${mois}`} className={classesBouton.principal}>
            Préparer {nomMois}
          </Link>
        </>
      )}

      {statut === "en cours" && (
        <>
          {totalBudget === 0 && (
            <div className="card flex flex-col gap-3 p-4">
              <p className="text-sm leading-normal">
                <strong className="block font-semibold">Ton budget de {nomMois} n&apos;est pas encore prêt.</strong>
                <span className="text-muted">Reprends les montants du mois dernier ou répartis ton reste dans tes enveloppes.</span>
              </p>
              <Link href="/budget/" className={classesBouton.principal}>
                Préparer mon budget
              </Link>
            </div>
          )}

          {rappelImport && (
            <div role="status" className="card flex items-center gap-2.5 py-2 pr-2 pl-3.5 shadow-none!">
              <RefreshCw size={18} className="flex-none text-muted" aria-hidden="true" />
              <p className="flex-1 text-[13px] leading-snug text-muted">
                <span className="font-medium text-fg">
                  {joursDepuisImport === null ? "Aucun relevé importé pour l'instant." : `Dernier import il y a ${joursDepuisImport} jours.`}
                </span>{" "}
                Tu es à jour ?
              </p>
              <Link href="/import/" className={`${classesBouton.lien} px-2.5!`}>
                Importer
              </Link>
            </div>
          )}

          {depassements.length > 0 && !alerteMasquee && (
            <div role="status" className="flex items-start gap-3 rounded-[22px] bg-over-soft py-3 pr-1.5 pl-3.5">
              <span className="mt-px flex h-6 w-6 flex-none items-center justify-center rounded-full bg-over text-white">
                <TriangleExclamationPoint size={15} strokeWidth={2.4} aria-hidden="true" />
              </span>
              <div className="flex-1 text-[13.5px] leading-normal">
                <p className="font-semibold">
                  {depassements.length === 1
                    ? `Alerte budget : ${depassements[0].enveloppe.nom} dépasse de ${euros(-depassements[0].reste)}`
                    : `Alerte budget : ${depassements.length} enveloppes dépassent`}
                </p>
                <p className="text-muted">
                  {depassements.length === 1
                    ? "Tu peux reprendre ce montant sur une autre enveloppe."
                    : depassements.map((d) => `${d.enveloppe.nom} (${euros(-d.reste)})`).join(", ") + "."}
                </p>
                <button
                  type="button"
                  onClick={() => ouvrirTransfert(transfertPourDepassement(etats))}
                  className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-over-text"
                >
                  <ArrowLeftRight size={15} aria-hidden="true" />
                  Déplacer de l&apos;argent
                </button>
              </div>
              <button
                type="button"
                onClick={() => setAlerteMasquee(true)}
                aria-label="Masquer l'alerte"
                className="flex h-9 w-9 flex-none items-center justify-center rounded-full text-over-text"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="card px-4 pt-4 pb-3.5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[15px] font-semibold tracking-tight">Budget du mois</h2>
              <span className="num text-sm font-semibold" style={{ color: COULEURS_JAUGE[jaugeGlobale].texte }}>
                {pourcent(ratioGlobal)}
              </span>
            </div>
            <Barre ratio={ratioGlobal} couleur={COULEURS_JAUGE[jaugeGlobale].barre} hauteur={10} className="mt-3 mb-2.5" />
            <p className="num text-[13px] text-muted">
              Dépensé <strong className="font-semibold text-fg">{montant(totalDepense)}</strong> / {montant(totalBudget)}
            </p>
          </div>

          <div className="card px-3 pt-3.5 pb-3">
            <div className="flex items-center justify-between px-1 pb-1">
              <h2 className="text-[15px] font-semibold tracking-tight">Mes enveloppes</h2>
              <Link href="/depenses/" className={classesBouton.lien}>
                Tout voir
                <ChevronRight size={15} aria-hidden="true" />
              </Link>
            </div>
            <div className="flex flex-col gap-2">
              {etats.map((e) => {
                const { Icone, couleur } = iconeEnveloppe(e.enveloppe.icone);
                const c = COULEURS_JAUGE[e.jauge];
                return (
                  <Link
                    key={e.enveloppe.id}
                    href={`/depenses/?enveloppe=${encodeURIComponent(e.enveloppe.id)}`}
                    className="flex flex-col gap-2.5 rounded-2xl bg-surface2 p-3 transition-transform active:scale-[.98]"
                  >
                    <span className="flex items-center gap-3">
                      <Bulle Icone={Icone} couleur={couleur} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-semibold">{e.enveloppe.nom}</span>
                        <span className="num mt-px block text-[12.5px] text-muted">
                          {montant(e.depense)} sur {montant(e.budget)}
                        </span>
                      </span>
                      <span className="flex-none text-right">
                        <span className="num block text-[15px] font-semibold" style={{ color: e.reste < 0 ? "var(--over-text)" : undefined }}>
                          {montant(Math.abs(e.reste))}
                        </span>
                        <span className="block text-xs text-muted">{e.reste < 0 ? "de dépassement" : "restants"}</span>
                      </span>
                    </span>
                    <span className="flex items-center gap-2.5">
                      <Barre ratio={e.ratio} couleur={c.barre} hauteur={6} className="flex-1" />
                      <span className="num min-w-[38px] text-right text-xs font-semibold" style={{ color: c.texte }}>
                        {pourcent(e.ratio)}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>

          {prochains.length > 0 && (
            <div className="card px-3 pt-3.5 pb-3">
              <div className="flex items-center justify-between px-1 pb-1">
                <h2 className="text-[15px] font-semibold tracking-tight">Prochains prélèvements</h2>
                <Link href="/charges/" className={classesBouton.lien}>
                  Tout voir
                  <ChevronRight size={15} aria-hidden="true" />
                </Link>
              </div>
              <div className="flex flex-col gap-2">
                {prochains.map((c) => {
                  const { Icone, couleur } = iconeCharge(c.nom);
                  const date = `${moisEnCours}-${String(c.jour).padStart(2, "0")}`;
                  const dans = ecartJours(jour, date);
                  return (
                    <div key={c.id} className="flex items-center gap-3 rounded-2xl bg-surface2 p-3">
                      <Bulle Icone={Icone} couleur={couleur} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14.5px] font-semibold">{c.nom}</p>
                        <p className="mt-px flex items-center gap-1.5 text-[12.5px] text-muted">
                          <Calendar size={14} aria-hidden="true" />
                          Le {dateCourte(date)} · {dans === 1 ? "demain" : `dans ${dans} jours`}
                        </p>
                      </div>
                      <p className="num text-[14.5px] font-semibold">{montant(c.montant)}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <Link href="/import/" className="card flex items-center gap-3 p-3.5 transition-transform active:scale-[.98]">
            <Bulle Icone={Landmark} couleur="var(--accent)" />
            <div className="min-w-0 flex-1">
              <p className="text-[14.5px] font-semibold">
                {reglages?.dernierImport ? `Dernier import le ${dateCourte(reglages.dernierImport)}` : "Comparer avec ma banque"}
              </p>
              <p className="mt-px text-[12.5px] text-muted">Relevé Excel (.xlsx) du Crédit Mutuel</p>
            </div>
            <ChevronRight size={18} className="text-muted" aria-hidden="true" />
          </Link>
        </>
      )}
    </section>
  );
}

/** « 222,81 € » → [« 222 », « ,81 € »] pour afficher les centimes en plus clair. */
function splitMontant(texte: string): [string, string] {
  const i = texte.lastIndexOf(",");
  return i === -1 ? [texte, ""] : [texte.slice(0, i), texte.slice(i)];
}

function Indicateur({ titre, separe, children }: { titre: string; separe?: boolean; children: React.ReactNode }) {
  return (
    <div className={separe ? "border-l border-white/15 pl-2.5" : ""}>
      <p className="text-xs opacity-70">{titre}</p>
      <p className="num mt-[3px] text-base font-semibold">{children}</p>
    </div>
  );
}

function BoutonRond({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="flex h-11 w-11 flex-none items-center justify-center rounded-full border border-line bg-surface active:scale-95"
    >
      {children}
    </Link>
  );
}
