// Relevé d'exemple, entièrement fictif, au format Crédit Mutuel (bouton « Utiliser un relevé d'exemple »).
// Il colle au fichier de départ d'exemple : loyer, énergie, Lidl, SNCF…
import { aujourdhui } from "./dates";

export async function releveExemple(): Promise<ArrayBuffer> {
  const XLSX = await import("xlsx");
  const jour = aujourdhui();
  const [a, m] = jour.split("-").map(Number);
  const dernierJour = Number(jour.slice(8, 10));
  // Date Excel (nombre de jours depuis le 30/12/1899) d'un jour du mois en cours, sans dépasser aujourd'hui.
  const serie = (j: number) => Math.round((Date.UTC(a, m - 1, Math.min(j, dernierJour)) - Date.UTC(1899, 11, 30)) / 86_400_000);
  const jjmm = (j: number) => `${String(Math.min(j, dernierJour)).padStart(2, "0")}${String(m).padStart(2, "0")}`;

  const operations: [number, string, number][] = [
    [1, "VIR SALAIRE EXEMPLE SARL", 2100],
    [3, `PAIEMENT CB ${jjmm(2)} PARIS LIDL 1234 CARTE 0000 X000000000000001`, -42.3],
    [5, "PRLV SEPA AGENCE LOYER EXEMPLE", -720],
    [6, `PAIEMENT PSC ${jjmm(5)} PARIS BOULANGERIE DU COIN CARTE 0000 X000000000000002`, -6.4],
    [8, "PRLV SEPA ASSURANCE HABITATION EXEMPLE", -18.4],
    [9, `PAIEMENT CB ${jjmm(8)} PARIS SNCF VOYAGEURS CARTE 0000 X000000000000003`, -35],
    [10, "PRLV SEPA ENERGIE EXEMPLE FACTURE", -71.2],
    [12, "PRLV SEPA BOX INTERNET EXEMPLE", -29.99],
    [13, `PAIEMENT CB ${jjmm(12)} PARIS CINEMA LE STUDIO CARTE 0000 X000000000000004`, -11.5],
    [15, "PRLV SEPA MOBILE EXEMPLE", -12.99],
    [16, `PAIEMENT CB ${jjmm(15)} PARIS LIBRAIRIE DES ARTS CARTE 0000 X000000000000005`, -24.9],
    [18, `PAIEMENT PSC ${jjmm(17)} PARIS PHARMACIE CENTRALE CARTE 0000 X000000000000006`, -8.5],
    [20, `PAIEMENT CB ${jjmm(19)} PARIS CARREFOUR CITY CARTE 0000 X000000000000007`, -27.4],
  ];
  const lignes: unknown[][] = [
    ["Situation de votre compte C/C EXEMPLE (EUR)"],
    ["R.I.B. : 00000 00000 00000000000"],
    [null, null, null, "Solde initial : "],
    ["Liste de vos comptes"],
    ["Date", "Valeur", "Libellé", "Débit", "Crédit", "Solde", "Dev"],
    ...operations
      .filter(([j]) => j <= dernierJour)
      .map(([j, libelle, montant]) => [serie(j), serie(j), libelle, montant < 0 ? montant : null, montant > 0 ? montant : null, null, "EUR"]),
    [],
    [null, null, null, "Solde au : ", null, 1000, "EUR"],
  ];
  const classeur = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(classeur, XLSX.utils.aoa_to_sheet(lignes), "Cpt 00000 00000000000");
  return XLSX.write(classeur, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
}
