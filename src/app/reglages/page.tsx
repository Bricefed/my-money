"use client";

// Écran 09 « Réglages » : sauvegarde, relevé, règles de classement, thème, remise à zéro.
import { useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowRight, Calendar, ChevronRight, Download, Landmark, Lock, Monitor, Moon, Plus, Search, Sun, Trash } from "lucide-react";
import { useActions } from "@/components/Actions";
import { Puce } from "@/components/Feuille";
import { RestaurerSauvegarde } from "@/components/RestaurerSauvegarde";
import { Bulle, classesBouton } from "@/components/ui";
import { chemin } from "@/lib/chemin";
import { aujourdhui, dateCourte, dateLongue, ecartJours } from "@/lib/dates";
import { db, type Regle, type Theme } from "@/lib/db";
import { iconeCharge, iconeEnveloppe } from "@/lib/icones";
import { normaliser } from "@/lib/rapprochement";
import { effacerTout, sauvegarder } from "@/lib/sauvegarde";

const RAPPEL_SAUVEGARDE_JOURS = 14;
const REGLES_VISIBLES = 15;

export default function Reglages() {
  const { confirmer } = useActions();
  const donnees = useLiveQuery(async () => {
    const [reglages, regles, enveloppes, charges] = await Promise.all([
      db.reglages.get("app"),
      db.regles.toArray(),
      db.enveloppes.orderBy("ordre").toArray(),
      db.chargesFixes.toArray(),
    ]);
    return { reglages, regles, enveloppes, charges };
  }, []);
  const [enCours, setEnCours] = useState(false);

  if (!donnees) return null;
  const { reglages, regles, enveloppes, charges } = donnees;
  const jour = aujourdhui();
  const derniere = reglages?.derniereSauvegarde;
  const ancienne = derniere ? ecartJours(derniere, jour) : null;
  const aJour = ancienne !== null && ancienne <= RAPPEL_SAUVEGARDE_JOURS;
  const theme = reglages?.theme ?? "systeme";

  const lancerSauvegarde = async () => {
    setEnCours(true);
    try {
      if (await sauvegarder()) confirmer("Sauvegarde enregistrée");
    } finally {
      setEnCours(false);
    }
  };

  const changerTheme = (t: Theme) =>
    db.transaction("rw", db.reglages, async () => {
      const r = await db.reglages.get("app");
      await db.reglages.put({ ...r, cle: "app", theme: t });
    });

  const toutEffacer = async () => {
    const ok = window.confirm(
      "Effacer toutes les données de cet appareil ?\n\nEnveloppes, dépenses, charges, règles et réglages seront supprimés définitivement. " +
        "Fais d'abord une sauvegarde si tu veux pouvoir les retrouver.",
    );
    if (!ok) return;
    await effacerTout();
    window.location.replace(chemin("/bienvenue/"));
  };

  return (
    <section className="flex flex-col gap-3.5">
      <h1 className="pt-1 text-2xl font-bold tracking-tight">Réglages</h1>

      <div className="flex items-start gap-3 rounded-[22px] bg-info-soft p-3.5">
        <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-accent text-white">
          <Lock size={17} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <p className="text-[13.5px] leading-snug">
          <strong className="block text-[14.5px] font-semibold">Tes données restent uniquement sur cet appareil.</strong>
          <span className="text-muted">Pas de compte, pas de serveur. Pense à sauvegarder de temps en temps.</span>
        </p>
      </div>

      <Sous titre="Sauvegarde" />
      <div className="card flex flex-col gap-3 p-3.5">
        <div className="flex items-center gap-3">
          <Bulle Icone={Calendar} couleur="var(--fg)" />
          <div className="flex-1 text-[13.5px] leading-snug">
            <p className="text-muted">Dernière sauvegarde</p>
            <p className="text-[14.5px] font-semibold">{derniere ? dateLongue(derniere).split(" ").slice(1).join(" ") : "Jamais"}</p>
          </div>
          <span
            className="rounded-full px-2 py-[3px] text-xs font-semibold whitespace-nowrap"
            style={{ background: aJour ? "var(--ok-soft)" : "var(--warn-soft)", color: aJour ? "var(--ok-text)" : "var(--warn-text)" }}
          >
            {ancienne === null ? "À faire" : ancienne === 0 ? "Aujourd'hui" : `Il y a ${ancienne} jour${ancienne > 1 ? "s" : ""}`}
          </span>
        </div>
        <button type="button" onClick={lancerSauvegarde} disabled={enCours} className={`${classesBouton.principal} min-h-12! text-[15px]! shadow-none!`}>
          <Download size={18} aria-hidden="true" />
          Sauvegarder mes données
        </button>
        <RestaurerSauvegarde />
        <p className="text-[12.5px] leading-snug text-muted">
          Un fichier JSON est enregistré sur ton appareil. Garde-le dans tes fichiers ou sur une clé.
        </p>
      </div>

      <Sous titre="Relevé bancaire" />
      <Link href="/import/" className="card flex items-center gap-3 p-3.5 transition-transform active:scale-[.98]">
        <Bulle Icone={Landmark} couleur="var(--accent)" />
        <div className="min-w-0 flex-1">
          <p className="text-[14.5px] font-semibold">Importer un relevé</p>
          <p className="text-[12.5px] text-muted">
            {reglages?.dernierImport ? `Dernier import le ${dateCourte(reglages.dernierImport)}` : "Relevé Excel (.xlsx) du Crédit Mutuel"}
          </p>
        </div>
        <ChevronRight size={18} className="text-muted" aria-hidden="true" />
      </Link>

      <Regles regles={regles} enveloppes={enveloppes} charges={charges} />

      <Sous titre="Apparence" />
      <div role="group" aria-label="Thème" className="flex gap-0.5 rounded-full border border-line bg-surface2 p-1">
        {(
          [
            ["clair", "Clair", Sun],
            ["sombre", "Sombre", Moon],
            ["systeme", "Système", Monitor],
          ] as const
        ).map(([valeur, libelle, Icone]) => (
          <button
            key={valeur}
            type="button"
            aria-pressed={theme === valeur}
            onClick={() => changerTheme(valeur)}
            className={`flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-full text-sm ${
              theme === valeur ? "bg-ink font-semibold text-ink-text" : "font-medium text-muted"
            }`}
          >
            <Icone size={17} strokeWidth={1.75} aria-hidden="true" />
            {libelle}
          </button>
        ))}
      </div>

      <Sous titre="Données" />
      <button
        type="button"
        onClick={toutEffacer}
        className="card flex w-full items-center gap-3 p-3.5 text-left transition-transform active:scale-[.98]"
      >
        <Bulle Icone={Trash} couleur="var(--over-text)" />
        <span className="min-w-0 flex-1">
          <span className="block text-[14.5px] font-semibold text-over-text">Effacer toutes les données</span>
          <span className="block text-[12.5px] text-muted">Repart d&apos;un appareil vide, avec le premier lancement</span>
        </span>
      </button>

      <p className="mt-2.5 text-center text-xs text-muted">My Money · tout reste sur cet appareil</p>
    </section>
  );
}

function Sous({ titre }: { titre: string }) {
  return <p className="px-1 pt-1 text-[13px] font-medium text-muted">{titre}</p>;
}

/** Règles de classement : recherche, suppression (avec annulation), ajout. */
function Regles({
  regles,
  enveloppes,
  charges,
}: {
  regles: Regle[];
  enveloppes: { id: string; nom: string; icone: string }[];
  charges: { id: string; nom: string }[];
}) {
  const { confirmer } = useActions();
  const [recherche, setRecherche] = useState("");
  const [toutVoir, setToutVoir] = useState(false);
  const [motCle, setMotCle] = useState("");
  const [cible, setCible] = useState<string | undefined>();

  const parEnveloppe = new Map(enveloppes.map((e) => [e.id, e]));
  const parCharge = new Map(charges.map((c) => [c.id, c]));
  const nomCible = (r: Regle) =>
    (r.cible === "enveloppe" ? parEnveloppe.get(r.cibleId)?.nom : parCharge.get(r.cibleId)?.nom) ?? "Supprimée";
  const filtre = normaliser(recherche);
  const triees = [...regles].sort((a, b) => a.motCle.localeCompare(b.motCle));
  const trouvees = filtre ? triees.filter((r) => normaliser(`${r.motCle} ${nomCible(r)}`).includes(filtre)) : triees;
  const visibles = toutVoir || filtre ? trouvees : trouvees.slice(0, REGLES_VISIBLES);
  const motNormalise = normaliser(motCle);
  const existe = regles.some((r) => normaliser(r.motCle) === motNormalise);

  const supprimer = async (r: Regle) => {
    await db.regles.delete(r.id!);
    confirmer(`Règle « ${r.motCle} » supprimée`, () => void db.regles.put(r));
  };
  const ajouter = async () => {
    if (!motNormalise || !cible || existe) return;
    await db.regles.add({ motCle: motNormalise, cible: "enveloppe", cibleId: cible });
    confirmer(`Règle « ${motNormalise} » ajoutée`);
    setMotCle("");
  };

  return (
    <>
      <div className="flex items-baseline justify-between px-1 pt-1">
        <p className="text-[13px] font-medium text-muted">Règles de classement</p>
        <p className="text-[12.5px] text-muted">
          {regles.length} règle{regles.length > 1 ? "s" : ""}
        </p>
      </div>

      {regles.length > REGLES_VISIBLES && (
        <label className="relative block">
          <Search size={17} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            aria-label="Rechercher une règle"
            placeholder="Rechercher un mot-clé ou une enveloppe"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            className="champ min-h-11 rounded-full! pl-10!"
          />
        </label>
      )}

      {regles.length > 0 && (
        <div className="card py-1.5 pr-1.5 pl-3.5">
          {visibles.map((r) => {
            const env = r.cible === "enveloppe" ? parEnveloppe.get(r.cibleId) : undefined;
            const { Icone, couleur } = env ? iconeEnveloppe(env.icone) : iconeCharge(nomCible(r));
            return (
              <div key={r.id} className="flex min-h-[50px] items-center gap-2.5 py-1">
                <span className="min-w-0 truncate text-[13px] font-semibold tracking-[.03em]">{r.motCle}</span>
                <ArrowRight size={15} className="flex-none text-muted" aria-hidden="true" />
                <span className="inline-flex min-w-0 items-center gap-1.5 text-[13px] font-medium">
                  <Bulle Icone={Icone} couleur={couleur} taille={26} />
                  <span className="truncate">
                    {nomCible(r)}
                    {r.cible === "chargeFixe" && <span className="text-muted"> · charge</span>}
                  </span>
                </span>
                <span className="flex-1" />
                <button
                  type="button"
                  onClick={() => supprimer(r)}
                  aria-label={`Supprimer la règle ${r.motCle}`}
                  className="flex h-11 w-11 flex-none items-center justify-center rounded-full text-muted active:scale-95"
                >
                  <Trash size={17} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            );
          })}
          {visibles.length === 0 && <p className="py-3 text-sm text-muted">Aucune règle ne correspond.</p>}
          {!toutVoir && !filtre && trouvees.length > REGLES_VISIBLES && (
            <button type="button" onClick={() => setToutVoir(true)} className={`${classesBouton.lien} w-full justify-center`}>
              Voir les {trouvees.length} règles
            </button>
          )}
        </div>
      )}

      <form
        className="card flex flex-col gap-2.5 p-3.5"
        onSubmit={(e) => {
          e.preventDefault();
          void ajouter();
        }}
      >
        <label className="flex flex-col gap-1.5 text-[12.5px] font-medium text-muted">
          Nouveau mot-clé, tel qu&apos;il apparaît sur le relevé
          <input
            value={motCle}
            onChange={(e) => setMotCle(e.target.value)}
            placeholder="Ex. PICARD"
            autoCapitalize="characters"
            className="champ uppercase"
          />
        </label>
        {existe && <p className="text-[12.5px] text-warn-text">Ce mot-clé a déjà une règle.</p>}
        <div role="group" aria-label="Enveloppe de la règle" className="-mx-3.5 flex gap-1.5 overflow-x-auto px-3.5 py-0.5 [scrollbar-width:none]">
          {enveloppes.map((e) => {
            const { Icone } = iconeEnveloppe(e.icone);
            return (
              <Puce key={e.id} active={e.id === cible} onClick={() => setCible(e.id)}>
                <Icone size={15} strokeWidth={1.75} aria-hidden="true" />
                {e.nom}
              </Puce>
            );
          })}
        </div>
        <button type="submit" disabled={!motNormalise || !cible || existe} className={classesBouton.secondaire}>
          <Plus size={18} aria-hidden="true" />
          Ajouter la règle
        </button>
      </form>
    </>
  );
}
