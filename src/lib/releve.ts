// Lecture d'un relevé Excel (.xlsx) exporté depuis l'espace Crédit Mutuel.
//
// Format constaté : une feuille par compte (« Cpt … »), 4 lignes d'en-tête,
// puis les colonnes Date | Valeur | Libellé | Débit | Crédit | Solde | Dev.
// Débit est négatif, Crédit positif ; la lecture s'arrête à « Solde au … ».
// Les dates sont lues en valeur Excel brute (sans fuseau horaire), sinon elles
// reculent d'un jour.
import type { Centimes, DateISO } from "./db";

export interface OperationReleve {
  /** Identifiant stable de l'opération (sert à ne pas l'importer deux fois). */
  ref: string;
  /** Date de comptabilisation. */
  date: DateISO;
  /** Date d'achat lue dans le libellé (« PAIEMENT CB 2511 … » → 25/11), si présente. */
  dateAchat?: DateISO;
  /** Toujours positif, en centimes. */
  montant: Centimes;
  sens: "debit" | "credit";
  libelle: string;
}

export interface Releve {
  compte: string;
  operations: OperationReleve[];
}

export class ErreurReleve extends Error {}

const normaliser = (s: unknown) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase();

const deux = (n: number) => String(n).padStart(2, "0");

/** Montant d'une cellule (nombre, ou texte « -1 234,56 ») → centimes positifs, ou null si vide. */
function centimes(v: unknown): Centimes | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(String(v).replace(/[\s  €]/g, "").replace(",", "."));
  return Number.isFinite(n) && n !== 0 ? Math.round(Math.abs(n) * 100) : null;
}

/** Date d'achat « JJMM » au début du libellé d'une opération carte, rattachée à la bonne année. */
function dateAchat(libelle: string, date: DateISO): DateISO | undefined {
  const m = libelle.match(/^(?:\d+ )?(?:PAIEMENTS?(?: CB| PSC)?|RETRAIT DAB) (\d{2})(\d{2}) /);
  if (!m) return undefined;
  const jour = Number(m[1]);
  const mois = Number(m[2]);
  if (jour < 1 || jour > 31 || mois < 1 || mois > 12) return undefined;
  let annee = Number(date.slice(0, 4));
  if (mois > Number(date.slice(5, 7))) annee -= 1; // achat de décembre comptabilisé en janvier
  const iso = `${annee}-${deux(mois)}-${deux(jour)}`;
  return iso <= date ? iso : undefined;
}

export async function lireReleve(contenu: ArrayBuffer): Promise<Releve> {
  // SheetJS n'est chargé que sur l'écran d'import.
  const XLSX = await import("xlsx");
  let classeur;
  try {
    classeur = XLSX.read(contenu, { type: "array" });
  } catch {
    throw new ErreurReleve("Ce fichier n'est pas un classeur Excel lisible.");
  }

  for (const nom of classeur.SheetNames) {
    const lignes = XLSX.utils.sheet_to_json<unknown[]>(classeur.Sheets[nom], { header: 1, raw: true, defval: null });
    const iEntete = lignes.findIndex((l) => {
      const t = l.map(normaliser);
      return t.includes("date") && t.includes("libelle") && (t.includes("debit") || t.includes("credit"));
    });
    if (iEntete === -1) continue;

    const entete = lignes[iEntete].map(normaliser);
    const col = (nomCol: string) => entete.indexOf(nomCol);
    const [cDate, cLibelle, cDebit, cCredit, cDevise] = [col("date"), col("libelle"), col("debit"), col("credit"), col("dev")];

    const operations: OperationReleve[] = [];
    const vus = new Map<string, number>();
    for (const l of lignes.slice(iEntete + 1)) {
      if (l.some((c) => normaliser(c).startsWith("solde au"))) break;
      const serie = l[cDate];
      if (typeof serie !== "number") continue;
      const d = XLSX.SSF.parse_date_code(serie);
      const date = `${d.y}-${deux(d.m)}-${deux(d.d)}`;
      const libelle = String(l[cLibelle] ?? "").replace(/\s+/g, " ").trim();
      const debit = cDebit >= 0 ? centimes(l[cDebit]) : null;
      const credit = cCredit >= 0 ? centimes(l[cCredit]) : null;
      if (cDevise >= 0 && l[cDevise] && normaliser(l[cDevise]) !== "eur") {
        throw new ErreurReleve(`Opération en devise « ${String(l[cDevise])} » : seuls les comptes en euros sont pris en charge.`);
      }
      if (!libelle || (debit === null && credit === null)) continue;
      const sens = debit !== null ? "debit" : "credit";
      const montant = (debit ?? credit)!;
      // Deux opérations identiques le même jour restent distinctes grâce au rang.
      const base = `${date}|${sens === "debit" ? -montant : montant}|${libelle}`;
      const rang = (vus.get(base) ?? 0) + 1;
      vus.set(base, rang);
      operations.push({ ref: `${base}|${rang}`, date, dateAchat: dateAchat(libelle, date), montant, sens, libelle });
    }

    const titre = String(lignes[0]?.[0] ?? "");
    const compte = titre.match(/compte (.+?) \(/)?.[1] ?? nom;
    return { compte, operations };
  }
  throw new ErreurReleve("Je ne trouve pas les colonnes Date, Libellé, Débit et Crédit dans ce fichier.");
}

/** Libellé lisible : « PAIEMENT CB 2111 FR SARREGUEMI IONOS SARL CARTE 8247 … » → « Sarreguemi Ionos Sarl ». */
export function libelleCourt(libelle: string): string {
  const l = libelle.toUpperCase();
  let texte =
    l.match(/^(?:\d+ )?PAIEMENTS?(?: CB| PSC)? \d{4} (.+?) CARTE \d+/)?.[1] ??
    l.match(/^RETRAIT DAB \d{4} (.+?) CARTE \d+/)?.[1]?.replace(/^/, "RETRAIT ") ??
    l.match(/^PRLV SEPA (.+)$/)?.[1] ??
    l.match(/^VIR (?:INST |SEPA )?(.+)$/)?.[1] ??
    l;
  texte = texte.replace(/^[A-Z]{2} (?:\d+ )?/, (m) => (/^(FR|IE|LU|DE|ES|IT|NL|BE|GB|US) /.test(m) ? "" : m));
  let mots = texte.split(" ").filter((m) => m && !/\d{5,}/.test(m) && !/^[A-Z0-9]*\d[A-Z0-9]*\d[A-Z0-9]{4,}$/.test(m));
  // Paiement carte : « TOULOUSE SNC SAILLE MALTE » commence par la ville, qu'on retire.
  if (/^(?:\d+ )?PAIEMENTS?/.test(l) && mots.length >= 3) mots = mots.slice(1);
  return mots
    .slice(0, 4)
    .map((m) => m.charAt(0) + m.slice(1).toLowerCase())
    .join(" ");
}
