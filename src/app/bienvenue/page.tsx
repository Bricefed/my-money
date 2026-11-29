"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ChevronRight, FileText, Lock, Pencil, TriangleExclamationPoint, Wallet } from "lucide-react";
import { RestaurerSauvegarde } from "@/components/RestaurerSauvegarde";
import { Bulle, ChampMontant, EnTete, PiedCollant, classesBouton } from "@/components/ui";
import { ErreurFichier, importerDepart, lireDepart, regleActive, type FichierDepart } from "@/lib/depart";
import { EXEMPLE_DEPART } from "@/lib/exemple-depart";
import { iconeCharge, iconeEnveloppe } from "@/lib/icones";
import { euros } from "@/lib/money";
import type { Centimes } from "@/lib/db";

const TAILLE_MAX = 2 * 1024 * 1024;

interface Verification {
  nomFichier: string;
  fichier: FichierDepart;
  revenu: Centimes;
}

// Écran 10 « Premier lancement » et écran 11 « Vérifie ton fichier ».
export default function Bienvenue() {
  const [verif, setVerif] = useState<Verification | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  const ouvrir = (nomFichier: string, contenu: string) => {
    try {
      const fichier = lireDepart(contenu);
      setErreur(null);
      setVerif({ nomFichier, fichier, revenu: fichier.revenus.reduce((s, r) => s + r.montant, 0) });
      window.scrollTo(0, 0);
    } catch (e) {
      setErreur(e instanceof ErreurFichier ? e.message : "Impossible de lire ce fichier.");
    }
  };

  const choisirFichier = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = ""; // permet de rechoisir le même fichier
    if (!f) return;
    if (f.size > TAILLE_MAX) return setErreur("Ce fichier est trop gros pour un fichier de départ (2 Mo maximum).");
    ouvrir(f.name, await f.text());
  };

  if (verif) return <VerifierFichier verif={verif} setVerif={setVerif} retour={() => setVerif(null)} />;

  return (
    <section className="flex flex-col gap-3.5 pb-7">
      <div className="hero px-5 pt-[22px] pb-6">
        <span className="glass flex h-12 w-12 items-center justify-center rounded-full">
          <Wallet size={22} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <h1 className="mt-[18px] text-[28px] leading-[1.15] font-semibold tracking-[-.03em]">Bienvenue dans ton budget</h1>
        <p className="mt-2 text-sm leading-normal opacity-80">
          Des enveloppes, tes chiffres, ton rythme. Aucun compte à créer : tout reste sur cet appareil.
        </p>
      </div>

      <h2 className="mt-1.5 text-base font-semibold tracking-tight">Comment veux-tu commencer ?</h2>

      <label className="card flex cursor-pointer items-center gap-3.5 p-4 transition-transform focus-within:outline-2 focus-within:outline-accent active:scale-[.98]">
        <Bulle Icone={FileText} couleur="var(--accent)" taille={48} />
        <span className="min-w-0 flex-1">
          <span className="block text-[15.5px] font-semibold">Importer mon fichier de départ</span>
          <span className="mt-0.5 block text-[13px] leading-snug text-muted">
            Un fichier JSON avec tes catégories, charges fixes et règles de classement.
          </span>
        </span>
        <ChevronRight size={18} className="text-muted" aria-hidden="true" />
        <input type="file" accept=".json,application/json" onChange={choisirFichier} className="sr-only" />
      </label>

      {erreur && (
        <div role="alert" className="flex items-start gap-2.5 rounded-2xl bg-over-soft px-3 py-2.5 text-[13px] leading-snug">
          <TriangleExclamationPoint size={18} className="mt-px flex-none text-over-text" aria-hidden="true" />
          <span>
            <strong className="block font-semibold">Ce fichier n&apos;a pas pu être lu</strong>
            <span className="text-muted">{erreur}</span>
          </span>
        </div>
      )}

      <button
        type="button"
        onClick={() => ouvrir("exemple-depart.json", JSON.stringify(EXEMPLE_DEPART))}
        className={`${classesBouton.lien} -mt-1.5 self-center`}
      >
        Essayer avec un fichier d&apos;exemple
      </button>

      <Link
        href="/bienvenue/charges/"
        className="card flex items-center gap-3.5 p-4 transition-transform active:scale-[.98]"
      >
        <Bulle Icone={Pencil} couleur="var(--fg)" taille={48} />
        <span className="min-w-0 flex-1">
          <span className="block text-[15.5px] font-semibold">Commencer à la main</span>
          <span className="mt-0.5 block text-[13px] leading-snug text-muted">
            Tu saisis tes charges fixes, puis tu répartis ton budget en enveloppes.
          </span>
        </span>
        <ChevronRight size={18} className="text-muted" aria-hidden="true" />
      </Link>

      <RestaurerSauvegarde libelle="J'ai une sauvegarde" className={`${classesBouton.lien} gap-1.5 self-center`} />

      <p className="flex items-start gap-2.5 px-1 pt-1.5 text-[12.5px] leading-normal text-muted">
        <Lock size={18} strokeWidth={1.75} className="mt-px flex-none" aria-hidden="true" />
        Tes données restent uniquement sur cet appareil. Tu pourras tout modifier plus tard.
      </p>
    </section>
  );
}

function VerifierFichier({
  verif,
  setVerif,
  retour,
}: {
  verif: Verification;
  setVerif: (v: Verification) => void;
  retour: () => void;
}) {
  const router = useRouter();
  const [enCours, setEnCours] = useState(false);
  const { fichier: f, revenu } = verif;

  const basculer = (liste: "enveloppes" | "chargesFixes" | "regles", index: number) => {
    const copie = f[liste].map((x, i) => (i === index ? { ...x, garder: !x.garder } : x));
    setVerif({ ...verif, fichier: { ...f, [liste]: copie } });
  };

  const enveloppesGardees = f.enveloppes.filter((e) => e.garder);
  const chargesGardees = f.chargesFixes.filter((c) => c.garder);
  const reglesActives = f.regles.filter((r) => regleActive(f, r));
  const totalCharges = chargesGardees.reduce((s, c) => s + c.montant, 0);
  const totalEnveloppes = enveloppesGardees.reduce((s, e) => s + e.budget, 0);
  const reste = revenu - totalCharges;
  const depassement = totalEnveloppes - reste;
  const trop = revenu > 0 && depassement > 0;
  const total = f.enveloppes.length + f.chargesFixes.length + f.regles.length;
  const gardes = enveloppesGardees.length + chargesGardees.length + reglesActives.length;
  const nomCible = (cible: "chargeFixe" | "enveloppe", id: string) =>
    (cible === "chargeFixe" ? f.chargesFixes : f.enveloppes).find((x) => x.id === id)?.nom ?? id;

  const valider = async () => {
    setEnCours(true);
    try {
      await importerDepart(f, revenu);
      router.push("/bienvenue/enveloppes/");
    } catch {
      setEnCours(false);
      alert("L'enregistrement a échoué. Réessaie.");
    }
  };

  return (
    <section className="flex flex-1 flex-col gap-3">
      <EnTete titre="Vérifie ton fichier" retour={retour} />

      <div className="card flex items-center gap-3 p-3">
        <Bulle Icone={FileText} couleur="var(--accent)" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{verif.nomFichier}</p>
          <p className="text-[12.5px] text-muted">
            {f.enveloppes.length} catégories · {f.chargesFixes.length} charges · {f.regles.length} règles
          </p>
        </div>
      </div>

      <p className="px-0.5 text-[13px] leading-snug text-muted">
        Décoche ce que tu ne veux pas garder. Tu pourras tout modifier ensuite.
      </p>

      <div className="card flex flex-col gap-2.5 p-3.5">
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-muted">
            Revenu du mois{f.revenus.length > 1 ? ` · ${f.revenus.map((r) => r.nom).join(" + ")}` : ""}
          </span>
          <ChampMontant
            label="Revenu du mois"
            valeur={revenu}
            onValider={(c) => setVerif({ ...verif, revenu: c })}
            taille="grand"
          />
        </label>
        <div className="num flex justify-between gap-2 text-[13px] text-muted">
          <span>Charges gardées {euros(totalCharges)}</span>
          <span>
            Reste <strong className="font-semibold text-fg">{euros(reste)}</strong>
          </span>
        </div>
      </div>

      <TitreSection titre="Catégories" compte={`${enveloppesGardees.length} / ${f.enveloppes.length}`} />
      <div className="card px-1.5 py-1">
        {f.enveloppes.map((e, i) => {
          const { Icone, couleur } = iconeEnveloppe(e.icone);
          return (
            <LigneCochable key={e.id} coche={e.garder} onBasculer={() => basculer("enveloppes", i)} aria={`Garder la catégorie ${e.nom}`}>
              <Bulle Icone={Icone} couleur={couleur} taille={34} />
              <span className="min-w-0 flex-1 text-[14.5px] font-semibold">{e.nom}</span>
              <span className="num text-sm font-semibold">{euros(e.budget)}</span>
            </LigneCochable>
          );
        })}
      </div>

      <TitreSection titre="Charges fixes" compte={`${chargesGardees.length} / ${f.chargesFixes.length}`} />
      <div className="card px-1.5 py-1">
        {f.chargesFixes.map((c, i) => {
          const { Icone, couleur } = iconeCharge(c.nom);
          return (
            <LigneCochable key={c.id} coche={c.garder} onBasculer={() => basculer("chargesFixes", i)} aria={`Garder la charge ${c.nom}`}>
              <Bulle Icone={Icone} couleur={couleur} taille={34} />
              <span className="min-w-0 flex-1">
                <span className="block text-[14.5px] font-semibold">{c.nom}</span>
                <span className="block text-xs text-muted">Le {c.jour} du mois</span>
              </span>
              <span className="num text-sm font-semibold">{euros(c.montant)}</span>
            </LigneCochable>
          );
        })}
      </div>

      {f.regles.length > 0 && (
        <details className="group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between px-0.5 pt-1">
            <h2 className="text-base font-semibold tracking-tight">Règles de classement</h2>
            <span className="num flex items-center gap-1 text-[12.5px] text-muted">
              {reglesActives.length} / {f.regles.length}
              <ChevronRight size={16} className="transition-transform group-open:rotate-90" aria-hidden="true" />
            </span>
          </summary>
          <div className="card mt-2 px-1.5 py-1">
            {f.regles.map((r, i) => {
              const cibleGardee = regleActive(f, { ...r, garder: true });
              return (
                <LigneCochable
                  key={`${r.motCle}-${i}`}
                  coche={r.garder}
                  attenue={!regleActive(f, r)}
                  onBasculer={() => basculer("regles", i)}
                  aria={`Garder la règle ${r.motCle}`}
                >
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex items-center gap-2 text-[13.5px]">
                      <strong className="truncate font-semibold tracking-[.03em]">{r.motCle}</strong>
                      <ArrowRight size={15} className="flex-none text-muted" aria-hidden="true" />
                      <span className="truncate">{nomCible(r.cible, r.cibleId)}</span>
                    </span>
                    {!cibleGardee && (
                      <span className="text-xs text-warn-text">
                        {r.cible === "chargeFixe" ? "Charge non gardée" : "Catégorie non gardée"} : règle ignorée
                      </span>
                    )}
                  </span>
                </LigneCochable>
              );
            })}
          </div>
        </details>
      )}

      <PiedCollant>
        <div className="num flex justify-between text-[13px] text-muted">
          <span>
            {gardes} éléments gardés sur {total}
          </span>
          <span>Enveloppes : {euros(totalEnveloppes)}</span>
        </div>
        {trop && (
          <div role="status" className="flex items-start gap-2.5 rounded-[14px] bg-over-soft px-3 py-2.5 text-[13px] leading-snug">
            <span className="mt-px flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full bg-over text-white">
              <TriangleExclamationPoint size={13} strokeWidth={2.6} aria-hidden="true" />
            </span>
            <span>
              <strong className="block font-semibold">
                Tes enveloppes font {euros(depassement)} de plus que ton reste ({euros(reste)}).
              </strong>
              <span className="text-muted">Décoche une catégorie, ou ajuste les montants à l&apos;étape suivante.</span>
            </span>
          </div>
        )}
        <button
          type="button"
          onClick={valider}
          disabled={enCours || enveloppesGardees.length + chargesGardees.length === 0}
          className={classesBouton.principal}
        >
          {trop ? "Valider quand même" : "Valider"}
        </button>
      </PiedCollant>
    </section>
  );
}

function TitreSection({ titre, compte }: { titre: string; compte: string }) {
  return (
    <div className="flex items-baseline justify-between px-0.5 pt-1">
      <h2 className="text-base font-semibold tracking-tight">{titre}</h2>
      <span className="num text-[12.5px] text-muted">{compte}</span>
    </div>
  );
}

function LigneCochable({
  coche,
  onBasculer,
  aria,
  attenue,
  children,
}: {
  coche: boolean;
  onBasculer: () => void;
  aria: string;
  attenue?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className={`flex min-h-[54px] cursor-pointer items-center gap-3 p-2 ${(attenue ?? !coche) ? "opacity-50" : ""}`}>
      <input type="checkbox" checked={coche} onChange={onBasculer} aria-label={aria} className="h-5 w-5 flex-none accent-accent" />
      {children}
    </label>
  );
}
