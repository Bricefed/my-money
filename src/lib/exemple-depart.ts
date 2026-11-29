// Fichier de départ d'exemple, entièrement fictif, au même format que depart.json.
export const EXEMPLE_DEPART = {
  version: 1,
  revenus: [{ nom: "Salaire", montant: 2100, jour: 28 }],
  chargesFixes: [
    { id: "loyer", nom: "Loyer", montant: 720, jour: 5, motCle: "LOYER" },
    { id: "electricite", nom: "Électricité", montant: 64.5, jour: 10, motCle: "ENERGIE" },
    { id: "internet", nom: "Internet", montant: 29.99, jour: 12, motCle: "BOX" },
    { id: "telephone", nom: "Téléphone", montant: 12.99, jour: 15, motCle: "MOBILE" },
    { id: "assurance", nom: "Assurance habitation", montant: 18.4, jour: 8, motCle: "ASSURANCE" },
  ],
  enveloppes: [
    { id: "courses", nom: "Courses", icone: "🛒", budgetPropose: 300 },
    { id: "transport", nom: "Transport", icone: "🚌", budgetPropose: 80 },
    { id: "sorties", nom: "Sorties", icone: "🎟️", budgetPropose: 90 },
    { id: "sante", nom: "Santé", icone: "❤️", budgetPropose: 30 },
    { id: "imprevus", nom: "Imprévus", icone: "⚠️", budgetPropose: 100 },
    { id: "epargne", nom: "Épargne", icone: "🐷", budgetPropose: 150 },
  ],
  regles: [
    { motCle: "LOYER", cible: "chargeFixe", id: "loyer" },
    { motCle: "ENERGIE", cible: "chargeFixe", id: "electricite" },
    { motCle: "LIDL", cible: "enveloppe", id: "courses" },
    { motCle: "CARREFOUR", cible: "enveloppe", id: "courses" },
    { motCle: "MARCHE", cible: "enveloppe", id: "courses" },
    { motCle: "SNCF", cible: "enveloppe", id: "transport" },
    { motCle: "CINEMA", cible: "enveloppe", id: "sorties" },
    { motCle: "PHARMACIE", cible: "enveloppe", id: "sante" },
  ],
};
