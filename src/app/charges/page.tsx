"use client";

// Écran 05 « Charges fixes » : liste, modification en place, ajout, marge variable.
import { useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { Calendar, Info, Plus, Trash } from "lucide-react";
import { useActions } from "@/components/Actions";
import { Bulle, ChampMontant, EnTete, classesBouton } from "@/components/ui";
import {
  ajouterChargeFixe,
  changerMargeVariable,
  margeVariable,
  modifierChargeFixe,
  restaurerChargeFixe,
  supprimerChargeFixe,
  totalCharges,
} from "@/lib/budget";
import { dateCourte, libelleMois, moisCourant } from "@/lib/dates";
import { db, type Centimes, type ChargeFixe, type DateISO } from "@/lib/db";
import { iconeCharge } from "@/lib/icones";
import { euros, lireMontant, montantPourSaisie } from "@/lib/money";
import { motCleDepuisNom } from "@/lib/texte";

const NOUVELLE = "__nouvelle__";

/** Ce que le relevé importé dit d'une charge ce mois-ci. */
interface Passage {
  preleve: Centimes;
  derniere: DateISO;
}

export default function Charges() {
  const donnees = useLiveQuery(async () => {
    const mois = moisCourant();
    const [charges, marge, reglages, importees] = await Promise.all([
      db.chargesFixes.orderBy("jour").toArray(),
      margeVariable(),
      db.reglages.get("app"),
      db.importees.where("mois").equals(mois).toArray(),
    ]);
    // Total prélevé par charge ce mois-ci (une charge peut passer en plusieurs fois).
    const passages = new Map<string, Passage>();
    for (const i of importees) {
      if (i.type !== "charge" || !i.chargeId) continue;
      const p = passages.get(i.chargeId);
      passages.set(i.chargeId, {
        preleve: (p?.preleve ?? 0) - i.montant,
        derniere: p && p.derniere > i.date ? p.derniere : i.date,
      });
    }
    return { charges, marge, dernierImport: reglages?.dernierImport, passages, importCeMois: importees.length > 0 };
  }, []);
  const [enEdition, setEnEdition] = useState<string | null>(null);

  if (!donnees) return null;
  const { charges, marge, dernierImport, passages, importCeMois } = donnees;
  const total = totalCharges(charges);
  const passees = charges.filter((c) => passages.get(c.id)?.preleve === c.montant).length;
  const differentes = charges.filter((c) => passages.has(c.id) && passages.get(c.id)!.preleve !== c.montant).length;
  const enAttente = charges.length - passees - differentes;

  return (
    <section className="flex flex-col gap-3.5">
      <EnTete titre="Charges fixes" sousTitre={libelleMois(moisCourant())} retour="/budget/" />

      <div className="card p-4">
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-medium">Total mensuel</span>
          <span className="num text-2xl font-semibold tracking-tight">{euros(total + marge)}</span>
        </div>
        <p className="num mt-1 text-[13px] text-muted">
          {euros(total)} de charges + {euros(marge)} de marge variable
        </p>
        {importCeMois && dernierImport && (
          <>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Pastille niveau="ok">
                {passees} passée{passees > 1 ? "s" : ""}
              </Pastille>
              {differentes > 0 && (
                <Pastille niveau="warn">
                  {differentes} montant{differentes > 1 ? "s" : ""} différent{differentes > 1 ? "s" : ""}
                </Pastille>
              )}
              <Pastille niveau="neutre">{enAttente} en attente</Pastille>
            </div>
            <p className="mt-2 text-[12.5px] text-muted">D&apos;après le relevé importé le {dateCourte(dernierImport)}</p>
          </>
        )}
      </div>

      {!importCeMois && (
        <div className="flex items-center gap-3 rounded-[22px] bg-info-soft py-3 pr-2 pl-3.5">
          <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-accent text-white">
            <Info size={15} strokeWidth={2.4} aria-hidden="true" />
          </span>
          <p className="flex-1 text-[13.5px] leading-snug">
            <strong className="font-semibold">Vérifie tes prélèvements.</strong>{" "}
            <span className="text-muted">Importe ton relevé pour voir ce qui est passé.</span>
          </p>
          <Link href="/import/" className={`${classesBouton.lien} px-2!`}>
            Importer
          </Link>
        </div>
      )}

      {(charges.length > 0 || enEdition === NOUVELLE) && (
        <div className="card p-2">
          {charges.map((c) =>
            enEdition === c.id ? (
              <FormulaireCharge key={c.id} charge={c} onFermer={() => setEnEdition(null)} />
            ) : (
              <LigneCharge key={c.id} charge={c} passage={passages.get(c.id)} onModifier={() => setEnEdition(c.id)} />
            ),
          )}
          {enEdition === NOUVELLE && <FormulaireCharge onFermer={() => setEnEdition(null)} />}
        </div>
      )}

      {enEdition !== NOUVELLE && (
        <button type="button" onClick={() => setEnEdition(NOUVELLE)} className={classesBouton.pointille}>
          <Plus size={18} aria-hidden="true" />
          Ajouter une charge
        </button>
      )}

      <div className="card flex items-center gap-3 px-4 py-3.5">
        <span className="flex-1 text-sm leading-snug">
          <span className="block font-semibold">Marge pour les variables</span>
          <span className="text-[12.5px] text-muted">Électricité au réel, hors forfait…</span>
        </span>
        <ChampMontant
          label="Marge pour les variables"
          valeur={marge}
          onValider={changerMargeVariable}
          taille="pilule"
          className="w-24 flex-none"
        />
      </div>
    </section>
  );
}

function Pastille({ niveau, children }: { niveau: "ok" | "warn" | "neutre"; children: React.ReactNode }) {
  const styles = { ok: "bg-ok-soft text-ok-text", warn: "bg-warn-soft text-warn-text", neutre: "bg-surface2 text-muted" }[niveau];
  return <span className={`inline-flex items-center rounded-full px-2 py-[3px] text-xs font-semibold whitespace-nowrap ${styles}`}>{children}</span>;
}

function LigneCharge({ charge: c, passage, onModifier }: { charge: ChargeFixe; passage?: Passage; onModifier: () => void }) {
  const { Icone, couleur } = iconeCharge(c.nom);
  return (
    <button
      type="button"
      onClick={onModifier}
      aria-label={`Modifier ${c.nom}, ${euros(c.montant)} le ${c.jour} du mois`}
      className="flex min-h-[60px] w-full items-center gap-3 rounded-[14px] px-2 py-2.5 text-left active:bg-surface2"
    >
      <Bulle Icone={Icone} couleur={couleur} />
      <span className="flex min-w-0 flex-1 flex-col items-start gap-[3px]">
        <span className="truncate text-[14.5px] font-semibold">{c.nom}</span>
        <span className="flex items-center gap-1.5 text-[12.5px] text-muted">
          <Calendar size={14} aria-hidden="true" />
          Le {c.jour} du mois
        </span>
        {passage &&
          (passage.preleve === c.montant ? (
            <Pastille niveau="ok">Passée le {dateCourte(passage.derniere)}</Pastille>
          ) : (
            <Pastille niveau="warn">Montant différent · {euros(passage.preleve)} prélevés</Pastille>
          ))}
      </span>
      <span className="num text-[14.5px] font-semibold">{euros(c.montant)}</span>
    </button>
  );
}

/** Formulaire en place : modifie une charge existante, ou en crée une si `charge` est absent. */
function FormulaireCharge({ charge, onFermer }: { charge?: ChargeFixe; onFermer: () => void }) {
  const { confirmer } = useActions();
  const [nom, setNom] = useState(charge?.nom ?? "");
  const [montant, setMontant] = useState(charge ? montantPourSaisie(charge.montant) : "");
  const [jour, setJour] = useState(charge ? String(charge.jour) : "");
  const [motCle, setMotCle] = useState(charge?.motCle ?? "");

  const centimes = lireMontant(montant);
  const jourNum = Number(jour);
  const valide = !!nom.trim() && centimes !== null && centimes > 0 && Number.isInteger(jourNum) && jourNum >= 1 && jourNum <= 31;

  const enregistrer = async () => {
    if (!valide) return;
    const mot = motCle.trim().toUpperCase() || motCleDepuisNom(nom);
    if (charge) await modifierChargeFixe(charge.id, { nom: nom.trim(), montant: centimes, jour: jourNum, motCle: mot });
    else await ajouterChargeFixe(nom.trim(), centimes, jourNum, mot);
    onFermer();
    confirmer(charge ? "Charge modifiée" : `« ${nom.trim()} » ajoutée`);
  };

  const supprimer = async () => {
    if (!charge) return onFermer();
    const sauvegarde = await supprimerChargeFixe(charge.id);
    onFermer();
    confirmer(`« ${charge.nom} » supprimée`, () => void restaurerChargeFixe(sauvegarde));
  };

  const etiquette = "flex flex-col gap-1 text-[12.5px] font-medium text-muted";
  return (
    <form
      className="animate-fondu my-1 flex flex-col gap-2.5 rounded-2xl bg-surface2 p-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        void enregistrer();
      }}
    >
      <label className={etiquette}>
        Nom
        <input className="champ" value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ex. Loyer" autoFocus={!charge} />
      </label>
      <div className="flex gap-2.5">
        <label className={`${etiquette} min-w-0 flex-1`}>
          Montant (€)
          <input
            className="champ num"
            inputMode="decimal"
            value={montant}
            onChange={(e) => setMontant(e.target.value.replace(/[^\d,.\s]/g, ""))}
            placeholder="0,00"
          />
        </label>
        <label className={`${etiquette} w-[110px] flex-none`}>
          Jour du mois
          <input
            className="champ num"
            inputMode="numeric"
            value={jour}
            onChange={(e) => setJour(e.target.value.replace(/\D/g, "").slice(0, 2))}
            placeholder="1 à 31"
          />
        </label>
      </div>
      <label className={etiquette}>
        Mot-clé du relevé
        <input
          className="champ uppercase"
          value={motCle}
          onChange={(e) => setMotCle(e.target.value)}
          placeholder={nom ? motCleDepuisNom(nom) : "Ex. LOYER"}
          autoCapitalize="characters"
        />
        <span className="font-normal">Texte qui apparaît dans le libellé du prélèvement sur ton relevé.</span>
      </label>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={supprimer}
          aria-label={charge ? "Supprimer la charge" : "Abandonner"}
          className="flex h-11 w-11 flex-none items-center justify-center rounded-full border border-line bg-surface text-over-text active:scale-95"
        >
          <Trash size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
        <span className="flex-1" />
        <button type="button" onClick={onFermer} className={`${classesBouton.secondaire} min-h-11! w-auto!`}>
          Annuler
        </button>
        <button type="submit" disabled={!valide} className={`${classesBouton.principal} min-h-11! w-auto! text-[15px]! shadow-none!`}>
          Enregistrer
        </button>
      </div>
    </form>
  );
}
