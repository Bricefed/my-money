"use client";

// Écran 02 « Ajout de dépense » : feuille avec pavé numérique.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { Check, Delete, List, TriangleExclamationPoint, X } from "lucide-react";
import { useActions } from "./Actions";
import { Feuille, Puce } from "./Feuille";
import { classesBouton } from "./ui";
import { etatsEnveloppes, pourcent, type EtatEnveloppe } from "@/lib/calculs";
import { aujourdhui, moisDe } from "@/lib/dates";
import { db, type Centimes } from "@/lib/db";
import { ajouterDepense, depensesDuMois, supprimerDepense } from "@/lib/depenses";
import { iconeEnveloppe } from "@/lib/icones";
import { euros, lireMontant } from "@/lib/money";

const CLE_DERNIERE = "mm-derniere-enveloppe";
const TOUCHES = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ",", "0", "suppr"] as const;

function lireDerniere(): string | null {
  try {
    return localStorage.getItem(CLE_DERNIERE);
  } catch {
    return null;
  }
}

/** Applique une touche du pavé à la saisie (2 décimales max, 6 chiffres avant la virgule). */
function appuyer(saisie: string, touche: string): string {
  if (touche === "suppr") return saisie.slice(0, -1);
  if (touche === ",") return saisie.includes(",") ? saisie : (saisie || "0") + ",";
  const [entier, decimales] = saisie.split(",");
  if (decimales !== undefined) return decimales.length >= 2 ? saisie : saisie + touche;
  if (entier === "0") return touche;
  return entier.length >= 6 ? saisie : saisie + touche;
}

export function AjoutDepense({ onFermer }: { onFermer: () => void }) {
  const { confirmer } = useActions();
  const [saisie, setSaisie] = useState("");
  const [choix, setChoix] = useState<string | null>(lireDerniere);
  const [libelle, setLibelle] = useState("");
  const [date, setDate] = useState(aujourdhui());
  const [alerteMasquee, setAlerteMasquee] = useState(false);
  const [enCours, setEnCours] = useState(false);

  const mois = moisDe(date || aujourdhui());
  const etats = useLiveQuery(
    async () => etatsEnveloppes(await db.enveloppes.orderBy("ordre").toArray(), await depensesDuMois(mois), mois),
    [mois],
  );

  // Pavé utilisable aussi avec un clavier physique.
  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      const cible = e.target as HTMLElement;
      if (cible.tagName === "INPUT" || e.metaKey || e.ctrlKey) return;
      const t = e.key === "Backspace" ? "suppr" : e.key === "." ? "," : e.key;
      if ((TOUCHES as readonly string[]).includes(t)) {
        e.preventDefault();
        setSaisie((s) => appuyer(s, t));
      }
    };
    document.addEventListener("keydown", touche);
    return () => document.removeEventListener("keydown", touche);
  }, []);

  if (!etats) return null;
  const choisi = etats.find((e) => e.enveloppe.id === choix) ?? etats[0];
  const montant = lireMontant(saisie || "0") ?? 0;
  const possible = montant > 0 && !!choisi && !!date && !enCours;

  const ajouter = async () => {
    if (!possible) return;
    setEnCours(true);
    const env = choisi.enveloppe;
    const id = await ajouterDepense({
      montant,
      enveloppeId: env.id,
      libelle: libelle.trim() || env.nom,
      date,
      source: "saisie",
    });
    try {
      localStorage.setItem(CLE_DERNIERE, env.id);
    } catch {}
    onFermer();
    confirmer(`${euros(montant)} ajoutés à ${env.nom}`, () => void supprimerDepense(id));
  };

  return (
    <Feuille titre="Nouvelle dépense" onFermer={onFermer}>
      {choisi && !alerteMasquee && <AlerteEnveloppe etat={choisi} montant={montant} onMasquer={() => setAlerteMasquee(true)} />}

      <div className="text-center">
        <p className="text-sm text-muted">Montant</p>
        <p
          className="num text-[52px] leading-[1.12] font-semibold tracking-[-.04em]"
          style={{ color: saisie ? "var(--fg)" : "var(--muted)" }}
          aria-live="polite"
        >
          {saisie || "0"} €
        </p>
      </div>

      {etats.length === 0 ? (
        <p className="text-center text-sm text-muted">Crée d&apos;abord une enveloppe dans Budget.</p>
      ) : (
        <div role="group" aria-label="Enveloppe" className="-mx-5 flex gap-2 overflow-x-auto px-5 py-0.5 [scrollbar-width:none]">
          {etats.map(({ enveloppe: e }) => {
            const { Icone } = iconeEnveloppe(e.icone);
            return (
              <Puce key={e.id} active={e.id === choisi?.enveloppe.id} onClick={() => setChoix(e.id)}>
                <Icone size={18} strokeWidth={1.75} aria-hidden="true" />
                {e.nom}
              </Puce>
            );
          })}
        </div>
      )}

      <div className="flex gap-2">
        <input
          aria-label="Libellé (facultatif)"
          placeholder="Libellé (facultatif)"
          value={libelle}
          onChange={(e) => setLibelle(e.target.value)}
          className="champ min-h-11 flex-1 rounded-full!"
        />
        <input
          type="date"
          aria-label="Date"
          value={date}
          max="2099-12-31"
          onChange={(e) => setDate(e.target.value)}
          className="champ num min-h-11 w-[146px]! flex-none rounded-full! px-3! text-sm!"
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        {TOUCHES.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setSaisie((s) => appuyer(s, t))}
            aria-label={t === "suppr" ? "Effacer" : t === "," ? "Virgule" : t}
            className="num flex h-[52px] items-center justify-center rounded-[14px] bg-key text-[22px] font-medium transition-transform active:scale-[.97]"
          >
            {t === "suppr" ? <Delete size={24} strokeWidth={1.75} aria-hidden="true" /> : t}
          </button>
        ))}
      </div>

      <button type="button" onClick={ajouter} disabled={!possible} className={classesBouton.principal}>
        {montant > 0 && choisi ? `Ajouter ${euros(montant)} à ${choisi.enveloppe.nom}` : "Ajouter la dépense"}
      </button>
      <Link href="/depenses/" onClick={onFermer} className={`${classesBouton.lien} -my-1.5 gap-1.5 self-center`}>
        <List size={18} aria-hidden="true" />
        Voir les dépenses du mois
      </Link>
    </Feuille>
  );
}

/** Bandeau qui dit où en sera l'enveloppe après la dépense. */
function AlerteEnveloppe({ etat, montant, onMasquer }: { etat: EtatEnveloppe; montant: Centimes; onMasquer: () => void }) {
  const { enveloppe, budget, depense, reste } = etat;
  const apres = reste - montant;
  let texte: string;
  let niveau: "info" | "warn" | "over";
  if (montant <= 0) {
    texte = reste < 0 ? `Déjà dépassée de ${euros(-reste)}.` : `Tu as utilisé ${pourcent(etat.ratio)} de l'enveloppe. Reste ${euros(reste)}.`;
    niveau = etat.jauge === "ok" ? "info" : etat.jauge;
  } else if (apres >= 0) {
    const ratioApres = budget > 0 ? (depense + montant) / budget : 1;
    texte = `Après cette dépense : ${pourcent(ratioApres)} utilisés, il restera ${euros(apres)}.`;
    niveau = ratioApres >= 0.75 ? "warn" : "info";
  } else {
    texte = `Cette dépense fera dépasser l'enveloppe de ${euros(-apres)}.`;
    niveau = "over";
  }
  const couleurs = {
    info: { fond: "var(--info-soft)", pastille: "var(--accent)", lien: "var(--accent)" },
    warn: { fond: "var(--warn-soft)", pastille: "var(--warn)", lien: "var(--warn-text)" },
    over: { fond: "var(--over-soft)", pastille: "var(--over)", lien: "var(--over-text)" },
  }[niveau];
  const Icone = niveau === "info" ? Check : TriangleExclamationPoint;

  return (
    <div aria-live="polite" className="flex items-start gap-2.5 rounded-2xl py-2.5 pr-1.5 pl-3" style={{ background: couleurs.fond }}>
      <span
        className="mt-px flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full text-white"
        style={{ background: couleurs.pastille }}
      >
        <Icone size={13} strokeWidth={2.6} aria-hidden="true" />
      </span>
      <div className="flex-1 text-[13px] leading-snug">
        <p className="font-semibold">{niveau === "info" ? enveloppe.nom : `Alerte budget · ${enveloppe.nom}`}</p>
        <p className="text-muted">{texte}</p>
      </div>
      <button
        type="button"
        onClick={onMasquer}
        aria-label="Masquer l'alerte"
        className="flex h-8 w-8 flex-none items-center justify-center rounded-full"
        style={{ color: couleurs.lien }}
      >
        <X size={15} aria-hidden="true" />
      </button>
    </div>
  );
}
