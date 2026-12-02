"use client";

// Sur iPhone, le clavier recouvre la page sans la redimensionner : les éléments
// « fixed » collés en bas passent dessous. On suit donc la zone réellement visible
// (window.visualViewport) pour caler les feuilles au-dessus du clavier.
import { useSyncExternalStore } from "react";

export interface ZoneVisible {
  /** Décalage du haut de la zone visible, en px (iOS fait défiler la page à l'ouverture du clavier). */
  haut: number;
  /** Hauteur visible, en px. */
  hauteur: number;
  /** Hauteur cachée par le clavier, en px (0 s'il est fermé). */
  clavier: number;
}

const FERME: ZoneVisible = { haut: 0, hauteur: 0, clavier: 0 };
let zone = FERME;

function mesurer(): ZoneVisible {
  const vv = window.visualViewport;
  if (!vv) return FERME;
  const total = document.documentElement.clientHeight;
  const clavier = Math.max(0, Math.round(total - vv.offsetTop - vv.height));
  const suivante = { haut: Math.round(vv.offsetTop), hauteur: Math.round(vv.height), clavier };
  // Même objet si rien n'a changé : React ne redessine pas pour rien.
  if (suivante.haut === zone.haut && suivante.hauteur === zone.hauteur && suivante.clavier === zone.clavier) return zone;
  return (zone = suivante);
}

function abonner(rappel: () => void) {
  const vv = window.visualViewport;
  if (!vv) return () => {};
  vv.addEventListener("resize", rappel);
  vv.addEventListener("scroll", rappel);
  return () => {
    vv.removeEventListener("resize", rappel);
    vv.removeEventListener("scroll", rappel);
  };
}

export function useZoneVisible(): ZoneVisible {
  return useSyncExternalStore(abonner, mesurer, () => FERME);
}

/** Le clavier est-il ouvert ? (au-delà de 120 px cachés, ce n'est pas la barre d'outils de Safari) */
export const clavierOuvert = (z: ZoneVisible) => z.clavier > 120;
