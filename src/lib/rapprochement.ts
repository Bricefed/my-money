// Rapprochement d'un relevé avec le budget : chaque opération du mois choisi est classée
// (charge fixe, dépense déjà saisie, dépense manquante, entrée d'argent, déjà importée).
import { db, type Centimes, type ChargeFixe, type DateISO, type Depense, type Enveloppe, type Mois, type Regle } from "./db";
import { aujourdhui, ecartJours, moisDe } from "./dates";
import { libelleCourt, type OperationReleve } from "./releve";

export type Ligne =
  | { type: "dejaImportee"; op: OperationReleve }
  | { type: "charge"; op: OperationReleve; charge: ChargeFixe }
  | { type: "saisie"; op: OperationReleve; depense: Depense }
  | { type: "manquante"; op: OperationReleve; regle?: Regle; libelle: string }
  | { type: "entree"; op: OperationReleve };

/** Majuscules, sans accents ni espaces superflus : pour comparer libellés et mots-clés. */
export const normaliser = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/\s+/g, " ")
    .trim();

/** Règle dont le mot-clé apparaît dans le libellé (le mot-clé le plus long l'emporte). */
export function regleDe(libelle: string, regles: Regle[]): Regle | undefined {
  const l = normaliser(libelle);
  return regles
    .filter((r) => r.motCle.trim() && l.includes(normaliser(r.motCle)))
    .sort((a, b) => b.motCle.length - a.motCle.length)[0];
}

const titre = (motCle: string) =>
  normaliser(motCle)
    .toLowerCase()
    .replace(/(^|[\s'-])\p{L}/gu, (m) => m.toUpperCase());

/** Une dépense saisie correspond si même montant et date proche (date d'achat ou 3 jours d'écart). */
function correspond(d: Depense, op: OperationReleve): boolean {
  if (d.montant !== op.montant) return false;
  if (Math.abs(ecartJours(d.date, op.date)) <= 3) return true;
  return !!op.dateAchat && d.date >= addJours(op.dateAchat, -1) && d.date <= op.date;
}

function addJours(date: DateISO, n: number): DateISO {
  const d = new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)) + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export interface Contexte {
  charges: ChargeFixe[];
  regles: Regle[];
  /** Dépenses saisies à la main pas encore rapprochées d'une opération. */
  saisies: Depense[];
  refsImportees: Set<string>;
  /** Déjà prélevé ce mois-ci par charge, d'après les imports précédents (centimes). */
  dejaPreleve: Map<string, Centimes>;
}

export interface EtatCharge {
  charge: ChargeFixe;
  preleve: Centimes;
  ecart: Centimes;
}

/**
 * Total prélevé par charge sur le mois (une charge peut passer en plusieurs fois),
 * comparé au montant prévu.
 */
export function etatsCharges(lignes: Ligne[], ctx: Pick<Contexte, "charges" | "dejaPreleve">): EtatCharge[] {
  const totaux = new Map(ctx.dejaPreleve);
  for (const l of lignes) if (l.type === "charge") totaux.set(l.charge.id, (totaux.get(l.charge.id) ?? 0) + l.op.montant);
  return ctx.charges
    .filter((c) => totaux.has(c.id))
    .map((charge) => {
      const preleve = totaux.get(charge.id)!;
      return { charge, preleve, ecart: preleve - charge.montant };
    });
}

export function rapprocher(operations: OperationReleve[], ctx: Contexte): Ligne[] {
  const disponibles = [...ctx.saisies];
  return operations.map((op): Ligne => {
    if (ctx.refsImportees.has(op.ref)) return { type: "dejaImportee", op };
    if (op.sens === "credit") return { type: "entree", op };

    const regle = regleDe(op.libelle, ctx.regles);
    const l = normaliser(op.libelle);
    const charge =
      (regle?.cible === "chargeFixe" ? ctx.charges.find((c) => c.id === regle.cibleId) : undefined) ??
      ctx.charges.find((c) => c.motCle.trim() && l.includes(normaliser(c.motCle)));
    if (charge) return { type: "charge", op, charge };

    // Saisie la plus proche en date parmi celles de même montant.
    const candidates = disponibles.filter((d) => correspond(d, op));
    if (candidates.length) {
      const depense = candidates.sort((a, b) => Math.abs(ecartJours(a.date, op.date)) - Math.abs(ecartJours(b.date, op.date)))[0];
      disponibles.splice(disponibles.indexOf(depense), 1);
      return { type: "saisie", op, depense };
    }

    const regleEnveloppe = regle?.cible === "enveloppe" ? regle : undefined;
    return { type: "manquante", op, regle: regleEnveloppe, libelle: regleEnveloppe ? titre(regleEnveloppe.motCle) : libelleCourt(op.libelle) };
  });
}

/** Lit dans la base ce qu'il faut pour rapprocher les opérations d'un mois. */
export async function contexteDuMois(mois: Mois): Promise<Contexte> {
  const [charges, regles, importees] = await Promise.all([
    db.chargesFixes.toArray(),
    db.regles.toArray(),
    db.importees.toArray(),
  ]);
  // Saisies du mois, plus quelques jours autour (achat fin de mois comptabilisé le mois suivant).
  const debut = addJours(`${mois}-01`, -7);
  const fin = addJours(`${mois}-31`, 7);
  const dejaRapprochees = new Set(importees.map((i) => i.depenseId).filter((id): id is number => id !== undefined));
  const saisies = (await db.depenses.where("date").between(debut, fin, true, true).toArray()).filter(
    (d) => d.source === "saisie" && !dejaRapprochees.has(d.id!),
  );
  const dejaPreleve = new Map<string, Centimes>();
  for (const i of importees) {
    if (i.type === "charge" && i.chargeId && i.mois === mois) dejaPreleve.set(i.chargeId, (dejaPreleve.get(i.chargeId) ?? 0) - i.montant);
  }
  return { charges, regles, saisies, refsImportees: new Set(importees.map((i) => i.ref)), dejaPreleve };
}

/** Mois présents dans le relevé, du plus récent au plus ancien. */
export const moisDuReleve = (ops: OperationReleve[]) => [...new Set(ops.map((o) => moisDe(o.date)))].sort().reverse();

/** Réponse de l'utilisateur pour une dépense manquante. */
export interface Choix {
  ajouter: boolean | null;
  enveloppeId?: string;
  /** Mot-clé à mémoriser (« Toujours classer ce libellé ici »), ou vide. */
  memoriser?: string;
}

export interface Bilan {
  ajoutees: number;
  dejaSaisies: number;
  refusees: number;
  prelevements: number;
  ecarts: { nom: string; prevu: Centimes; preleve: Centimes }[];
  reglesCreees: { motCle: string; enveloppe: string }[];
  entrees: Centimes;
}

/** Enregistre l'import : dépenses acceptées, règles mémorisées, opérations traitées, date du dernier import. */
export async function enregistrerImport(
  lignes: Ligne[],
  choix: Map<string, Choix>,
  enveloppes: Enveloppe[],
  charges: EtatCharge[],
): Promise<Bilan> {
  const jour = aujourdhui();
  const nomEnveloppe = new Map(enveloppes.map((e) => [e.id, e.nom]));
  const bilan: Bilan = {
    ajoutees: 0,
    dejaSaisies: 0,
    refusees: 0,
    prelevements: 0,
    ecarts: charges.filter((c) => c.ecart !== 0).map((c) => ({ nom: c.charge.nom, prevu: c.charge.montant, preleve: c.preleve })),
    reglesCreees: [],
    entrees: 0,
  };

  await db.transaction("rw", [db.depenses, db.regles, db.importees, db.reglages], async () => {
    const reglesExistantes = new Set((await db.regles.toArray()).map((r) => normaliser(r.motCle)));
    for (const ligne of lignes) {
      if (ligne.type === "dejaImportee") continue;
      const { op } = ligne;
      const base = {
        ref: op.ref,
        mois: moisDe(op.date),
        date: op.date,
        montant: op.sens === "debit" ? -op.montant : op.montant,
        libelle: op.libelle,
        importeLe: jour,
      };
      if (ligne.type === "entree") {
        bilan.entrees += op.montant;
        await db.importees.put({ ...base, type: "entree" });
      } else if (ligne.type === "charge") {
        bilan.prelevements++;
        await db.importees.put({ ...base, type: "charge", chargeId: ligne.charge.id });
      } else if (ligne.type === "saisie") {
        bilan.dejaSaisies++;
        await db.importees.put({ ...base, type: "saisie", depenseId: ligne.depense.id });
      } else {
        const c = choix.get(op.ref);
        if (c?.ajouter && c.enveloppeId) {
          const depenseId = (await db.depenses.add({
            montant: op.montant,
            enveloppeId: c.enveloppeId,
            libelle: ligne.libelle,
            date: op.dateAchat ?? op.date,
            source: "import",
          })) as number;
          bilan.ajoutees++;
          await db.importees.put({ ...base, type: "depense", depenseId });
          const mot = c.memoriser ? normaliser(c.memoriser) : "";
          if (mot && !reglesExistantes.has(mot)) {
            await db.regles.add({ motCle: mot, cible: "enveloppe", cibleId: c.enveloppeId });
            reglesExistantes.add(mot);
            bilan.reglesCreees.push({ motCle: mot, enveloppe: nomEnveloppe.get(c.enveloppeId) ?? "" });
          }
        } else {
          bilan.refusees++;
          await db.importees.put({ ...base, type: "refusee" });
        }
      }
    }
    const r = await db.reglages.get("app");
    await db.reglages.put({ theme: "systeme", ...r, cle: "app", dernierImport: jour });
  });
  return bilan;
}
