"use client";

// Écran 17 « Déplacer de l'argent » d'une enveloppe à une autre (mois en cours).
import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { TriangleExclamationPoint } from "lucide-react";
import { useActions } from "./Actions";
import { Feuille } from "./Feuille";
import { ChampMontant, classesBouton } from "./ui";
import { etatsEnveloppes, type EtatEnveloppe } from "@/lib/calculs";
import { moisCourant } from "@/lib/dates";
import { db, type Centimes } from "@/lib/db";
import { depensesDuMois } from "@/lib/depenses";
import { iconeEnveloppe } from "@/lib/icones";
import { euros } from "@/lib/money";
import { annulerTransfert, deplacerArgent } from "@/lib/transferts";

export interface OptionsTransfert {
  depuis?: string;
  vers?: string;
  montant?: Centimes;
}

/** Préremplit le déplacement pour combler le premier dépassement avec l'enveloppe la mieux pourvue. */
export function transfertPourDepassement(etats: EtatEnveloppe[], versId?: string): OptionsTransfert {
  const cible = etats.find((e) => e.enveloppe.id === versId) ?? etats.find((e) => e.reste < 0);
  if (!cible) return {};
  const source = etats.filter((e) => e.enveloppe.id !== cible.enveloppe.id && e.reste > 0).sort((a, b) => b.reste - a.reste)[0];
  const besoin = Math.max(0, -cible.reste);
  return {
    vers: cible.enveloppe.id,
    depuis: source?.enveloppe.id,
    montant: source ? Math.min(besoin, source.reste) : besoin,
  };
}

export function DeplacerArgent({ options, onFermer }: { options: OptionsTransfert; onFermer: () => void }) {
  const { confirmer } = useActions();
  const mois = moisCourant();
  const etats = useLiveQuery(
    async () => etatsEnveloppes(await db.enveloppes.orderBy("ordre").toArray(), await depensesDuMois(mois), mois),
    [mois],
  );
  const [depuisId, setDepuisId] = useState(options.depuis);
  const [versId, setVersId] = useState(options.vers);
  const [montant, setMontant] = useState<Centimes>(options.montant ?? 0);
  const [enCours, setEnCours] = useState(false);

  if (!etats) return null;
  const depuis = etats.find((e) => e.enveloppe.id === depuisId);
  const vers = etats.find((e) => e.enveloppe.id === versId);
  const disponible = Math.max(0, depuis?.reste ?? 0);

  let erreur = "";
  if (depuis && vers && depuis.enveloppe.id === vers.enveloppe.id) erreur = "Choisis deux enveloppes différentes.";
  else if (depuis && montant > disponible) erreur = `${depuis.enveloppe.nom} n'a que ${euros(disponible)} disponibles.`;
  const possible = !!depuis && !!vers && montant > 0 && !erreur && !enCours;

  const rapides: { libelle: string; valeur: Centimes }[] = [];
  if (vers && vers.reste < 0) rapides.push({ libelle: `Le dépassement · ${euros(-vers.reste)}`, valeur: -vers.reste });
  for (const v of [1000, 2000, 5000]) rapides.push({ libelle: `${v / 100} €`, valeur: v });
  if (disponible > 0) rapides.push({ libelle: `Tout le disponible · ${euros(disponible)}`, valeur: disponible });

  const confirmerDeplacement = async () => {
    if (!possible) return;
    setEnCours(true);
    const id = await deplacerArgent(mois, depuis.enveloppe.id, vers.enveloppe.id, montant);
    onFermer();
    confirmer(`${euros(montant)} déplacés de ${depuis.enveloppe.nom} vers ${vers.enveloppe.nom}`, () => void annulerTransfert(id));
  };

  return (
    <Feuille titre="Déplacer de l'argent" onFermer={onFermer}>
      <p className="text-[12.5px] font-medium text-muted">Depuis l&apos;enveloppe</p>
      <ChoixEnveloppe etats={etats} choisi={depuisId} onChoisir={setDepuisId} label="Enveloppe source" />

      <label className="flex flex-col gap-1.5">
        <span className="text-[12.5px] font-medium text-muted">Montant</span>
        <ChampMontant label="Montant à déplacer" valeur={montant} onValider={setMontant} taille="tresGrand" className="[&_input]:text-center" />
      </label>
      <div className="flex flex-wrap gap-1.5">
        {rapides.map((r) => (
          <button
            key={r.libelle}
            type="button"
            onClick={() => setMontant(r.valeur)}
            className="num min-h-[34px] rounded-full border border-line bg-surface px-3 text-[12.5px] font-medium active:scale-[.97]"
          >
            {r.libelle}
          </button>
        ))}
      </div>

      <p className="text-[12.5px] font-medium text-muted">Vers l&apos;enveloppe</p>
      <ChoixEnveloppe etats={etats} choisi={versId} onChoisir={setVersId} label="Enveloppe cible" />

      {depuis && vers && !erreur && montant > 0 && (
        <div className="flex flex-col gap-2 rounded-2xl bg-surface2 px-3.5 py-3 text-[13.5px]">
          <LigneApercu nom={depuis.enveloppe.nom} avant={depuis.budget} apres={depuis.budget - montant} />
          <LigneApercu nom={vers.enveloppe.nom} avant={vers.budget} apres={vers.budget + montant} />
          <p className="text-xs text-muted">Montants prévus des deux enveloppes. Ton reste à répartir ne change pas.</p>
        </div>
      )}
      {erreur && (
        <p role="alert" className="flex items-center gap-1.5 text-[13px] text-over-text">
          <TriangleExclamationPoint size={15} aria-hidden="true" />
          {erreur}
        </p>
      )}

      <button type="button" onClick={confirmerDeplacement} disabled={!possible} className={classesBouton.principal}>
        {montant > 0 ? `Déplacer ${euros(montant)}` : "Déplacer"}
      </button>
    </Feuille>
  );
}

function ChoixEnveloppe({
  etats,
  choisi,
  onChoisir,
  label,
}: {
  etats: EtatEnveloppe[];
  choisi?: string;
  onChoisir: (id: string) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {etats.map(({ enveloppe: e, reste }) => {
        const { Icone } = iconeEnveloppe(e.icone);
        const actif = e.id === choisi;
        return (
          <button
            key={e.id}
            type="button"
            aria-pressed={actif}
            onClick={() => onChoisir(e.id)}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 text-[13px] whitespace-nowrap active:scale-[.97] ${
              actif ? "border-ink bg-ink font-semibold text-ink-text" : "border-line bg-surface font-medium"
            }`}
          >
            <Icone size={15} strokeWidth={1.75} aria-hidden="true" />
            {e.nom}
            <span className="num text-xs opacity-60">{reste < 0 ? `−${euros(-reste)}` : euros(reste)}</span>
          </button>
        );
      })}
    </div>
  );
}

function LigneApercu({ nom, avant, apres }: { nom: string; avant: Centimes; apres: Centimes }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="font-semibold">{nom}</span>
      <span className="num">
        <span className="text-muted">{euros(avant)} → </span>
        <strong className="font-semibold">{euros(apres)}</strong>
      </span>
    </div>
  );
}
