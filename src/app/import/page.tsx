"use client";

// Écrans 06 « Import du relevé », 07 « Vérification », 15 « Choix de l'enveloppe », 16 « Résumé ».
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowRight, Calendar, Check, FileText, Info, Lock, Tag, TriangleExclamationPoint, Upload, type LucideIcon } from "lucide-react";
import { Feuille, Puce } from "@/components/Feuille";
import { Bulle, EnTete, classesBouton } from "@/components/ui";
import { aujourdhui, dateCourte, dateLongue, libelleMois, moisCourant, moisDe } from "@/lib/dates";
import { db, type Enveloppe, type Mois } from "@/lib/db";
import { iconeCharge, iconeEnveloppe } from "@/lib/icones";
import { euros } from "@/lib/money";
import {
  contexteDuMois,
  enregistrerImport,
  etatsCharges,
  moisDuReleve,
  normaliser,
  rapprocher,
  type Bilan,
  type Choix,
  type Contexte,
  type Ligne,
} from "@/lib/rapprochement";
import { ErreurReleve, libelleCourt, lireReleve, type Releve } from "@/lib/releve";
import { releveExemple } from "@/lib/releve-exemple";

const TAILLE_MAX = 10 * 1024 * 1024;

type Manquante = Extract<Ligne, { type: "manquante" }>;

interface Verification {
  nomFichier: string;
  releve: Releve;
  mois: Mois;
  ctx: Contexte;
  lignes: Ligne[];
  choix: Map<string, Choix>;
}

export default function Import() {
  const router = useRouter();
  const enveloppes = useLiveQuery(() => db.enveloppes.orderBy("ordre").toArray(), []);
  const [verif, setVerif] = useState<Verification | null>(null);
  const [bilan, setBilan] = useState<Bilan | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  const preparer = async (nomFichier: string, releve: Releve, mois: Mois) => {
    const ctx = await contexteDuMois(mois);
    const lignes = rapprocher(
      releve.operations.filter((o) => moisDe(o.date) === mois),
      ctx,
    );
    const ids = new Set((enveloppes ?? []).map((e) => e.id));
    // Opération reconnue par une règle : réponse « Oui » préremplie dans la bonne enveloppe.
    const choix = new Map<string, Choix>();
    for (const l of lignes) {
      if (l.type !== "manquante") continue;
      const id = l.regle?.cibleId;
      choix.set(l.op.ref, id && ids.has(id) ? { ajouter: true, enveloppeId: id } : { ajouter: null });
    }
    setVerif({ nomFichier, releve, mois, ctx, lignes, choix });
    window.scrollTo(0, 0);
  };

  const ouvrir = async (nomFichier: string, contenu: ArrayBuffer) => {
    setEnCours(true);
    setErreur(null);
    try {
      const releve = await lireReleve(contenu);
      const mois = moisDuReleve(releve.operations);
      if (mois.length === 0) throw new ErreurReleve("Ce relevé ne contient aucune opération.");
      await preparer(nomFichier, releve, mois.includes(moisCourant()) ? moisCourant() : mois[0]);
    } catch (e) {
      setErreur(e instanceof ErreurReleve ? e.message : "Impossible de lire ce fichier.");
    } finally {
      setEnCours(false);
    }
  };

  const choisirFichier = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (f.size > TAILLE_MAX) return setErreur("Ce fichier est trop gros (10 Mo maximum).");
    await ouvrir(f.name, await f.arrayBuffer());
  };

  const valider = async () => {
    if (!verif || !enveloppes) return;
    setEnCours(true);
    try {
      setBilan(await enregistrerImport(verif.lignes, verif.choix, enveloppes, etatsCharges(verif.lignes, verif.ctx)));
      setVerif(null);
      window.scrollTo(0, 0);
    } catch {
      setErreur("L'enregistrement a échoué. Réessaie.");
    } finally {
      setEnCours(false);
    }
  };

  if (!enveloppes) return null;

  if (bilan) return <Resume bilan={bilan} onAccueil={() => router.push("/")} />;

  if (verif)
    return (
      <Verifier
        verif={verif}
        setVerif={setVerif}
        enveloppes={enveloppes}
        enCours={enCours}
        erreur={erreur}
        onMois={(m) => preparer(verif.nomFichier, verif.releve, m)}
        onValider={valider}
        onAnnuler={() => setVerif(null)}
      />
    );

  return (
    <section className="flex flex-col gap-3.5">
      <EnTete titre="Importer un relevé" retour="/" />
      <label className="flex cursor-pointer flex-col items-center gap-2.5 rounded-[22px] border-[1.5px] border-dashed border-line bg-surface px-5 py-9 text-center focus-within:border-accent hover:border-accent">
        <Bulle Icone={Upload} couleur="var(--accent)" taille={60} />
        <span className="text-[17px] font-semibold">Dépose ton relevé ici</span>
        <span className="text-sm leading-snug text-muted">
          Fichier Excel (.xlsx) exporté depuis
          <br />
          ton espace Crédit Mutuel
        </span>
        <span className={`${classesBouton.principal} pointer-events-none mt-1.5 min-h-12! w-auto! text-[15px]!`}>
          {enCours ? "Lecture…" : "Choisir un fichier"}
        </span>
        <input
          type="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          onChange={choisirFichier}
          disabled={enCours}
          className="sr-only"
        />
      </label>

      {erreur && <Alerte titre="Ce relevé n'a pas pu être lu" texte={erreur} />}

      <button
        type="button"
        disabled={enCours}
        onClick={async () => ouvrir("releve-exemple.xlsx", await releveExemple())}
        className={classesBouton.secondaire}
      >
        <FileText size={18} aria-hidden="true" />
        Utiliser un relevé d&apos;exemple
      </button>
      <p className="flex items-start gap-2.5 px-1 text-[13px] leading-normal text-muted">
        <Lock size={18} strokeWidth={1.75} className="mt-px flex-none" aria-hidden="true" />
        Le fichier est lu sur ton appareil. Rien n&apos;est envoyé sur internet.
      </p>
    </section>
  );
}

// ---------- Écran 07 : vérification ----------

function Verifier({
  verif,
  setVerif,
  enveloppes,
  enCours,
  erreur,
  onMois,
  onValider,
  onAnnuler,
}: {
  verif: Verification;
  setVerif: (v: Verification) => void;
  enveloppes: Enveloppe[];
  enCours: boolean;
  erreur: string | null;
  onMois: (m: Mois) => void;
  onValider: () => void;
  onAnnuler: () => void;
}) {
  const [feuille, setFeuille] = useState<Manquante | null>(null);
  const { lignes, choix, releve, mois } = verif;
  const parId = new Map(enveloppes.map((e) => [e.id, e]));

  const manquantes = lignes.filter((l): l is Manquante => l.type === "manquante");
  const saisies = lignes.filter((l): l is Extract<Ligne, { type: "saisie" }> => l.type === "saisie");
  const entrees = lignes.filter((l) => l.type === "entree");
  const dejaImportees = lignes.filter((l) => l.type === "dejaImportee").length;
  const charges = etatsCharges(lignes, verif.ctx);
  const nbPrelevements = lignes.filter((l) => l.type === "charge").length;
  const sansReponse = manquantes.filter((l) => choix.get(l.op.ref)?.ajouter == null).length;
  const aTraiter = lignes.length - dejaImportees;
  const moisDisponibles = moisDuReleve(releve.operations).slice(0, 3);
  const opsDuMois = releve.operations.filter((o) => moisDe(o.date) === mois);

  const changerChoix = (ref: string, c: Choix) => setVerif({ ...verif, choix: new Map(choix).set(ref, c) });

  return (
    <section className="flex flex-col gap-3.5">
      <EnTete titre="Importer un relevé" retour={onAnnuler} />

      <div className="card flex items-center gap-3 py-3 pr-2 pl-3">
        <Bulle Icone={FileText} couleur="var(--accent)" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{verif.nomFichier}</p>
          <p className="text-[12.5px] text-muted">
            {opsDuMois.length} opérations
            {opsDuMois.length > 0 && ` · du ${dateCourte(opsDuMois[0].date)} au ${dateCourte(opsDuMois.at(-1)!.date)}`}
          </p>
        </div>
        <button type="button" onClick={onAnnuler} className={`${classesBouton.lien} px-2.5!`}>
          Changer
        </button>
      </div>

      {moisDisponibles.length > 1 && (
        <div role="group" aria-label="Mois importé" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
          {moisDisponibles.map((m) => (
            <Puce key={m} active={m === mois} onClick={() => m !== mois && onMois(m)}>
              {libelleMois(m)}
            </Puce>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        <Pastille niveau="ok">{saisies.length} déjà saisie{saisies.length > 1 ? "s" : ""}</Pastille>
        <Pastille niveau="warn">{manquantes.length} à vérifier</Pastille>
        <Pastille niveau="neutre">
          {nbPrelevements + entrees.length} revenu{entrees.length + nbPrelevements > 1 ? "s" : ""} et prélèvements
        </Pastille>
        {dejaImportees > 0 && <Pastille niveau="neutre">{dejaImportees} déjà importée{dejaImportees > 1 ? "s" : ""}</Pastille>}
      </div>

      {aTraiter === 0 && (
        <div className="card p-4 text-sm leading-normal text-muted">
          Toutes les opérations de {libelleMois(mois).toLowerCase()} ont déjà été importées. Tu es à jour.
        </div>
      )}

      {manquantes.length > 0 && (
        <>
          <div>
            <h2 className="mt-1 text-base font-semibold tracking-tight">À vérifier</h2>
            <p className="mt-0.5 text-[13px] leading-snug text-muted">
              Ces opérations ne correspondent à aucune dépense saisie. Celles reconnues par une règle sont déjà classées.
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            {manquantes.map((l) => (
              <CarteManquante
                key={l.op.ref}
                ligne={l}
                choix={choix.get(l.op.ref) ?? { ajouter: null }}
                enveloppe={parId.get(choix.get(l.op.ref)?.enveloppeId ?? "")}
                onOui={() => {
                  const c = choix.get(l.op.ref);
                  if (c?.enveloppeId) changerChoix(l.op.ref, { ...c, ajouter: true });
                  else setFeuille(l);
                }}
                onNon={() => changerChoix(l.op.ref, { ...choix.get(l.op.ref), ajouter: false })}
                onModifier={() => setFeuille(l)}
              />
            ))}
          </div>
        </>
      )}

      {saisies.length > 0 && (
        <>
          <div>
            <h2 className="mt-1 text-base font-semibold tracking-tight">Déjà saisies · validées</h2>
            <p className="mt-0.5 text-[13px] leading-snug text-muted">Même montant, à la date d&apos;achat ou à 3 jours près : rien à faire.</p>
          </div>
          <div className="card px-2 py-1.5">
            {saisies.map(({ op, depense }) => {
              const env = parId.get(depense.enveloppeId);
              const { Icone, couleur } = iconeEnveloppe(env?.icone ?? "tag");
              return (
                <div key={op.ref} className="flex items-center gap-3 px-1 py-2.5">
                  <Bulle Icone={Icone} couleur={couleur} />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-[13.5px] font-semibold">{libelleCourt(op.libelle)}</span>
                    <span className="text-xs text-muted">
                      Saisie « {depense.libelle} » du {dateCourte(depense.date)} · {env?.nom}
                    </span>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="num text-sm font-semibold">− {euros(op.montant)}</span>
                    <Pastille niveau="ok">
                      <Check size={12} strokeWidth={2.6} aria-hidden="true" />
                      Validée
                    </Pastille>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {(charges.length > 0 || entrees.length > 0) && (
        <>
          <h2 className="mt-1 text-base font-semibold tracking-tight">Revenu et prélèvements</h2>
          <div className="card px-2 py-1.5">
            {entrees.map(({ op }) => (
              <LigneConnue
                key={op.ref}
                Icone={ArrowRight}
                couleur="var(--ok)"
                titre={libelleCourt(op.libelle)}
                sousTitre={`${dateCourte(op.date)} · Entrée d'argent`}
                montant={`+ ${euros(op.montant)}`}
                couleurMontant="var(--ok-text)"
              />
            ))}
            {charges.map(({ charge, preleve, ecart }) => {
              const { Icone, couleur } = iconeCharge(charge.nom);
              const nb = lignes.filter((l) => l.type === "charge" && l.charge.id === charge.id).length;
              return (
                <LigneConnue
                  key={charge.id}
                  Icone={Icone}
                  couleur={couleur}
                  titre={charge.nom}
                  sousTitre={`Charge fixe · ${nb > 1 ? `${nb} prélèvements` : "prélevée"}`}
                  montant={`− ${euros(preleve)}`}
                  ecart={ecart !== 0 ? `Montant différent · ${euros(charge.montant)} prévus` : undefined}
                />
              );
            })}
          </div>
        </>
      )}

      {erreur && <Alerte titre="Import impossible" texte={erreur} />}

      <button
        type="button"
        onClick={onValider}
        disabled={enCours || sansReponse > 0 || aTraiter === 0}
        className={`${classesBouton.principal} mt-1`}
      >
        {sansReponse > 0
          ? `Réponds à ${sansReponse} opération${sansReponse > 1 ? "s" : ""}`
          : `Valider l'import`}
      </button>
      <button type="button" onClick={onAnnuler} className={classesBouton.secondaire}>
        Annuler
      </button>

      {feuille && (
        <ChoixEnveloppe
          ligne={feuille}
          choix={choix.get(feuille.op.ref) ?? { ajouter: null }}
          enveloppes={enveloppes}
          onValider={(c) => {
            changerChoix(feuille.op.ref, c);
            setFeuille(null);
          }}
          onFermer={() => setFeuille(null)}
        />
      )}
    </section>
  );
}

function CarteManquante({
  ligne,
  choix,
  enveloppe,
  onOui,
  onNon,
  onModifier,
}: {
  ligne: Manquante;
  choix: Choix;
  enveloppe?: Enveloppe;
  onOui: () => void;
  onNon: () => void;
  onModifier: () => void;
}) {
  const { op, regle } = ligne;
  const icone = enveloppe ? iconeEnveloppe(enveloppe.icone) : null;
  return (
    <div className="card flex flex-col gap-2.5 p-3.5">
      <div className="flex items-center gap-2.5">
        <Bulle Icone={Tag} couleur="var(--muted)" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-semibold tracking-[.01em]">{ligne.libelle}</p>
          <p className="truncate text-xs text-muted">
            {dateCourte(op.dateAchat ?? op.date)} · {op.libelle}
          </p>
        </div>
        <p className="num text-[14.5px] font-semibold">− {euros(op.montant)}</p>
      </div>
      <div className="flex items-center gap-2.5">
        <span className="flex-1 text-sm leading-snug font-semibold">
          {regle ? "Dépense reconnue. L'ajouter ?" : "Cette dépense manque. L'ajouter ?"}
        </span>
        <div role="group" aria-label="Ajouter cette dépense ?" className="flex w-[136px] flex-none gap-0.5 rounded-full border border-line bg-surface2 p-[3px]">
          {[
            { libelle: "Oui", actif: choix.ajouter === true, action: onOui },
            { libelle: "Non", actif: choix.ajouter === false, action: onNon },
          ].map((b) => (
            <button
              key={b.libelle}
              type="button"
              aria-pressed={b.actif}
              onClick={b.action}
              className={`min-h-9 flex-1 rounded-full text-sm ${b.actif ? "bg-ink font-semibold text-ink-text" : "font-medium text-muted"}`}
            >
              {b.libelle}
            </button>
          ))}
        </div>
      </div>
      {choix.ajouter === true && enveloppe && icone && (
        <button
          type="button"
          onClick={onModifier}
          className="animate-fondu flex w-full items-center gap-2.5 rounded-2xl bg-surface2 px-3 py-2.5 text-left active:scale-[.98]"
        >
          <Bulle Icone={icone.Icone} couleur={icone.couleur} taille={32} />
          <span className="min-w-0 flex-1 text-[13.5px]">
            <span className="block font-semibold">Ajoutée dans {enveloppe.nom}</span>
            <span className="block truncate text-xs text-muted">
              {choix.memoriser
                ? `« ${normaliser(choix.memoriser)} » ira dans ${enveloppe.nom} aux prochains imports`
                : regle
                  ? `Règle « ${regle.motCle} »`
                  : "Touche pour changer d'enveloppe"}
            </span>
          </span>
          <span className="text-[13px] font-semibold text-accent">Modifier</span>
        </button>
      )}
      {choix.ajouter === false && <p className="text-[12.5px] text-muted">Elle ne sera pas ajoutée à tes dépenses.</p>}
    </div>
  );
}

// ---------- Écran 15 : dans quelle enveloppe ? ----------

function ChoixEnveloppe({
  ligne,
  choix,
  enveloppes,
  onValider,
  onFermer,
}: {
  ligne: Manquante;
  choix: Choix;
  enveloppes: Enveloppe[];
  onValider: (c: Choix) => void;
  onFermer: () => void;
}) {
  const { op, regle } = ligne;
  const [enveloppeId, setEnveloppeId] = useState(choix.enveloppeId);
  const [memoriser, setMemoriser] = useState(!!choix.memoriser);
  const [motCle, setMotCle] = useState(choix.memoriser ?? libelleCourt(op.libelle).toUpperCase());
  const choisie = enveloppes.find((e) => e.id === enveloppeId);
  // Une règle existe déjà vers une autre enveloppe : on propose de la remplacer seulement si l'enveloppe change.
  const proposerMemoire = !regle || regle.cibleId !== enveloppeId;

  return (
    <Feuille titre="Dans quelle enveloppe ?" onFermer={onFermer}>
      <div className="rounded-2xl bg-surface2 px-3.5 py-3">
        <p className="text-[13.5px] font-semibold tracking-[.01em]">{op.libelle}</p>
        <p className="num mt-0.5 text-[12.5px] text-muted">
          {dateCourte(op.dateAchat ?? op.date)} · {euros(op.montant)}
        </p>
      </div>
      <div role="group" aria-label="Enveloppe" className="flex flex-wrap gap-2">
        {enveloppes.map((e) => {
          const { Icone } = iconeEnveloppe(e.icone);
          return (
            <Puce key={e.id} active={e.id === enveloppeId} onClick={() => setEnveloppeId(e.id)}>
              <Icone size={18} strokeWidth={1.75} aria-hidden="true" />
              {e.nom}
            </Puce>
          );
        })}
      </div>
      {regle && !proposerMemoire && (
        <p className="flex items-center gap-2 text-[13px] text-muted">
          <Info size={18} aria-hidden="true" />
          Classée par la règle « {regle.motCle} ».
        </p>
      )}
      {proposerMemoire && (
        <div className="flex flex-col gap-2">
          <label className="flex cursor-pointer items-start gap-3 py-0.5">
            <input
              type="checkbox"
              checked={memoriser}
              onChange={(e) => setMemoriser(e.target.checked)}
              className="mt-px h-5 w-5 flex-none accent-accent"
            />
            <span className="text-sm leading-snug">
              <span className="block font-semibold">Toujours classer ce libellé ici</span>
              <span className="block text-[12.5px] text-muted">
                {choisie
                  ? `Les libellés contenant ce mot-clé iront dans ${choisie.nom} aux prochains imports.`
                  : "Choisis d'abord une enveloppe."}
              </span>
            </span>
          </label>
          {memoriser && (
            <input
              aria-label="Mot-clé à mémoriser"
              value={motCle}
              onChange={(e) => setMotCle(e.target.value)}
              autoCapitalize="characters"
              className="champ min-h-11 uppercase"
            />
          )}
        </div>
      )}
      <button
        type="button"
        disabled={!choisie || (memoriser && proposerMemoire && !motCle.trim())}
        onClick={() =>
          onValider({ ajouter: true, enveloppeId, memoriser: memoriser && proposerMemoire ? motCle.trim() : undefined })
        }
        className={classesBouton.principal}
      >
        {choisie ? `Ajouter à ${choisie.nom}` : "Ajouter"}
      </button>
    </Feuille>
  );
}

// ---------- Écran 16 : résumé ----------

function Resume({ bilan, onAccueil }: { bilan: Bilan; onAccueil: () => void }) {
  const tuiles = [
    { n: bilan.ajoutees, libelle: "Dépenses ajoutées", couleur: "var(--accent)" },
    { n: bilan.dejaSaisies, libelle: "Déjà saisies, ignorées", couleur: "var(--ok-text)" },
    { n: bilan.refusees, libelle: "Refusées, ignorées", couleur: "var(--muted)" },
    { n: bilan.prelevements, libelle: "Prélèvements vérifiés", couleur: "var(--ok-text)" },
  ];
  const s = (n: number) => (n > 1 ? "s" : "");
  return (
    <section className="flex flex-col gap-3.5">
      <EnTete titre="Importer un relevé" retour="/" />
      <div className="hero animate-fondu px-[18px] py-5">
        <span className="glass flex h-11 w-11 items-center justify-center rounded-full">
          <Check size={22} strokeWidth={2.2} aria-hidden="true" />
        </span>
        <p className="mt-3.5 text-2xl leading-tight font-semibold tracking-tight">Relevé importé</p>
        <p className="mt-1.5 text-[14.5px] leading-snug opacity-80">
          {bilan.ajoutees} ajoutée{s(bilan.ajoutees)}, {bilan.dejaSaisies + bilan.refusees} ignorée{s(bilan.dejaSaisies + bilan.refusees)},{" "}
          {bilan.prelevements} prélèvement{s(bilan.prelevements)} vérifié{s(bilan.prelevements)}.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {tuiles.map((t) => (
          <div key={t.libelle} className="card px-4 py-3.5">
            <p className="num text-[26px] font-semibold tracking-tight" style={{ color: t.couleur }}>
              {t.n}
            </p>
            <p className="mt-0.5 text-[13px] leading-snug text-muted">{t.libelle}</p>
          </div>
        ))}
      </div>

      {(bilan.entrees > 0 || bilan.ecarts.length > 0 || bilan.reglesCreees.length > 0) && (
        <div className="card px-3.5 py-1.5">
          {bilan.entrees > 0 && (
            <Note Icone={ArrowRight} fond="var(--ok-soft)" couleur="var(--ok-text)">
              Entrées d&apos;argent : {euros(bilan.entrees)}
            </Note>
          )}
          {bilan.ecarts.map((e) => (
            <Note key={e.nom} Icone={TriangleExclamationPoint} fond="var(--warn-soft)" couleur="var(--warn-text)">
              {e.nom} : {euros(e.preleve)} prélevés au lieu de {euros(e.prevu)}
            </Note>
          ))}
          {bilan.reglesCreees.map((r) => (
            <Note key={r.motCle} Icone={Check} fond="var(--info-soft)" couleur="var(--accent)">
              Règle mémorisée : {r.motCle} → {r.enveloppe}
            </Note>
          ))}
        </div>
      )}

      <div className="card flex items-center gap-3 p-3.5">
        <Bulle Icone={Calendar} couleur="var(--fg)" />
        <div className="flex-1 text-[13.5px] leading-snug">
          <p className="text-muted">Date du dernier import</p>
          <p className="text-[14.5px] font-semibold">Aujourd&apos;hui, {dateLongue(aujourdhui()).split(" ").slice(1).join(" ")}</p>
        </div>
        <Pastille niveau="ok">À jour</Pastille>
      </div>
      <button type="button" onClick={onAccueil} className={classesBouton.principal}>
        Retour à l&apos;accueil
      </button>
      <Link href="/depenses/" className={`${classesBouton.lien} -mt-1 self-center`}>
        Voir les dépenses du mois
      </Link>
    </section>
  );
}

// ---------- Petits éléments ----------

function Pastille({ niveau, children }: { niveau: "ok" | "warn" | "neutre"; children: React.ReactNode }) {
  const styles = {
    ok: "bg-ok-soft text-ok-text",
    warn: "bg-warn-soft text-warn-text",
    neutre: "bg-surface2 text-muted",
  }[niveau];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-[3px] text-xs font-semibold whitespace-nowrap ${styles}`}>{children}</span>;
}

function LigneConnue({
  Icone,
  couleur,
  titre,
  sousTitre,
  montant,
  couleurMontant,
  ecart,
}: {
  Icone: LucideIcon;
  couleur: string;
  titre: string;
  sousTitre: string;
  montant: string;
  couleurMontant?: string;
  ecart?: string;
}) {
  return (
    <div className="flex items-center gap-3 px-1 py-2.5">
      <Bulle Icone={Icone} couleur={couleur} />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
        <span className="max-w-full truncate text-[13.5px] font-semibold">{titre}</span>
        <span className="text-xs text-muted">{sousTitre}</span>
        {ecart && <Pastille niveau="warn">{ecart}</Pastille>}
      </div>
      <span className="num text-sm font-semibold" style={{ color: couleurMontant }}>
        {montant}
      </span>
    </div>
  );
}

function Note({
  Icone,
  fond,
  couleur,
  children,
}: {
  Icone: LucideIcon;
  fond: string;
  couleur: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2.5 py-2.5 text-[13.5px] leading-snug">
      <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full" style={{ background: fond, color: couleur }}>
        <Icone size={14} aria-hidden="true" />
      </span>
      <span className="flex-1">{children}</span>
    </div>
  );
}

function Alerte({ titre, texte }: { titre: string; texte: string }) {
  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-2xl bg-over-soft px-3 py-2.5 text-[13px] leading-snug">
      <TriangleExclamationPoint size={18} className="mt-px flex-none text-over-text" aria-hidden="true" />
      <span>
        <strong className="block font-semibold">{titre}</strong>
        <span className="text-muted">{texte}</span>
      </span>
    </div>
  );
}
