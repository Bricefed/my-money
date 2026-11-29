import {
  Activity,
  Bus,
  Car,
  Coins,
  Droplet,
  FileText,
  Gift,
  Heart,
  House,
  Landmark,
  Package,
  PawPrint,
  PiggyBank,
  Play,
  Receipt,
  Shield,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Stethoscope,
  Tag,
  Ticket,
  TrainFront,
  Umbrella,
  Utensils,
  Wifi,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { slug } from "./texte";

export interface IconeEnveloppe {
  Icone: LucideIcon;
  couleur: string;
  libelle: string;
}

/** Icônes proposées pour les enveloppes, avec la couleur des maquettes. */
export const ICONES_ENVELOPPE = {
  cart: { Icone: ShoppingCart, couleur: "#2F3CF4", libelle: "Caddie" },
  bus: { Icone: Bus, couleur: "#0EA5E9", libelle: "Bus" },
  train: { Icone: TrainFront, couleur: "#0EA5E9", libelle: "Train" },
  car: { Icone: Car, couleur: "#0EA5E9", libelle: "Voiture" },
  ticket: { Icone: Ticket, couleur: "#A855F7", libelle: "Ticket" },
  food: { Icone: Utensils, couleur: "#A855F7", libelle: "Restaurant" },
  heart: { Icone: Heart, couleur: "#EC4899", libelle: "Cœur" },
  health: { Icone: Stethoscope, couleur: "#EC4899", libelle: "Santé" },
  bag: { Icone: ShoppingBag, couleur: "#7C3AED", libelle: "Sac" },
  shirt: { Icone: Shirt, couleur: "#7C3AED", libelle: "Vêtement" },
  umbrella: { Icone: Umbrella, couleur: "#64748B", libelle: "Parapluie" },
  coins: { Icone: Coins, couleur: "#0D9488", libelle: "Pièces" },
  piggy: { Icone: PiggyBank, couleur: "#0D9488", libelle: "Tirelire" },
  gift: { Icone: Gift, couleur: "#CA8A04", libelle: "Cadeau" },
  paw: { Icone: PawPrint, couleur: "#CA8A04", libelle: "Animal" },
  package: { Icone: Package, couleur: "#CA8A04", libelle: "Colis" },
  home: { Icone: House, couleur: "#2F3CF4", libelle: "Maison" },
  tag: { Icone: Tag, couleur: "#64748B", libelle: "Étiquette" },
} satisfies Record<string, IconeEnveloppe>;

export type CleIcone = keyof typeof ICONES_ENVELOPPE;
export const CLES_ICONES = Object.keys(ICONES_ENVELOPPE) as CleIcone[];

export function iconeEnveloppe(cle: string): IconeEnveloppe {
  return ICONES_ENVELOPPE[cle as CleIcone] ?? ICONES_ENVELOPPE.tag;
}

/** Icône suivante (toucher la bulle d'une enveloppe fait défiler les icônes). */
export function iconeSuivante(cle: string): CleIcone {
  const i = CLES_ICONES.indexOf(cle as CleIcone);
  return CLES_ICONES[(i + 1) % CLES_ICONES.length];
}

const EMOJIS: Record<string, CleIcone> = {
  "🛒": "cart", "🚆": "train", "🚇": "train", "🚌": "bus", "🚗": "car", "⛽": "car",
  "🍻": "ticket", "🎟": "ticket", "🎬": "ticket", "🍽": "food", "🍔": "food",
  "🩺": "health", "💊": "health", "❤": "heart", "🛍": "bag", "👕": "shirt",
  "⚠": "umbrella", "☂": "umbrella", "💰": "coins", "🐷": "piggy", "🎁": "gift",
  "🐾": "paw", "📦": "package", "🏠": "home", "🏷": "tag",
};

const MOTS_ENVELOPPE: [string, CleIcone][] = [
  ["course", "cart"], ["aliment", "cart"], ["transport", "bus"], ["essence", "car"], ["voiture", "car"],
  ["sortie", "ticket"], ["loisir", "ticket"], ["resto", "food"], ["sante", "heart"], ["shopping", "bag"],
  ["vetement", "shirt"], ["imprevu", "umbrella"], ["epargne", "piggy"], ["cadeau", "gift"],
  ["animal", "paw"], ["animaux", "paw"], ["maison", "home"], ["autre", "package"],
];

/** Icône du fichier de départ (emoji ou clé) → clé d'icône de l'app ; sinon déduite du nom. */
export function cleIconeDepuis(icone: string | undefined, nom: string): CleIcone {
  if (icone) {
    if (icone in ICONES_ENVELOPPE) return icone as CleIcone;
    const sansVariante = icone.replace(/[️‍]/g, "");
    for (const [emoji, cle] of Object.entries(EMOJIS)) if (sansVariante.startsWith(emoji)) return cle;
  }
  const s = slug(nom);
  return MOTS_ENVELOPPE.find(([mot]) => s.includes(mot))?.[1] ?? "tag";
}

/** Icône d'une charge fixe, déduite de son nom (non stockée). */
const MOTS_CHARGE: [string, LucideIcon, string][] = [
  ["loyer", House, "#2F3CF4"],
  ["electri", Zap, "#CA8A04"], ["edf", Zap, "#CA8A04"], ["gaz", Zap, "#CA8A04"], ["energie", Zap, "#CA8A04"],
  ["eau", Droplet, "#0EA5E9"],
  ["internet", Wifi, "#2F3CF4"], ["box", Wifi, "#2F3CF4"], ["fibre", Wifi, "#2F3CF4"],
  ["telephone", Smartphone, "#0D9488"], ["mobile", Smartphone, "#0D9488"], ["forfait", Smartphone, "#0D9488"],
  ["mutuelle", Heart, "#EC4899"], ["assurance", Shield, "#0EA5E9"],
  ["sport", Activity, "#A855F7"],
  ["abonnement", Play, "#7C3AED"], ["streaming", Play, "#7C3AED"], ["netflix", Play, "#7C3AED"], ["spotify", Play, "#7C3AED"],
  ["auto", Car, "#0EA5E9"], ["voiture", Car, "#0EA5E9"], ["navigo", Bus, "#0EA5E9"], ["transport", Bus, "#0EA5E9"],
  ["impot", Receipt, "#64748B"], ["taxe", Receipt, "#64748B"],
  ["banc", Landmark, "#64748B"], ["banque", Landmark, "#64748B"], ["frais", Landmark, "#64748B"], ["credit", Landmark, "#64748B"],
];

export function iconeCharge(nom: string): { Icone: LucideIcon; couleur: string } {
  const s = slug(nom);
  const trouve = MOTS_CHARGE.find(([mot]) => s.includes(mot));
  return trouve ? { Icone: trouve[1], couleur: trouve[2] } : { Icone: FileText, couleur: "#64748B" };
}
