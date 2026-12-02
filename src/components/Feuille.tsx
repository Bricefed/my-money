"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { clavierOuvert, useZoneVisible } from "./useZoneVisible";

/**
 * Feuille qui monte du bas de l'écran (ajout, modification…). Échap ou toucher le fond la ferme.
 * Elle reste au-dessus du clavier : son cadre suit la zone visible de l'écran.
 */
export function Feuille({ titre, onFermer, children }: { titre: string; onFermer: () => void; children: React.ReactNode }) {
  const zone = useZoneVisible();
  const clavier = clavierOuvert(zone);
  const feuille = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const touche = (e: KeyboardEvent) => e.key === "Escape" && onFermer();
    document.addEventListener("keydown", touche);
    const avant = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", touche);
      document.body.style.overflow = avant;
    };
  }, [onFermer]);

  // Quand le clavier s'ouvre ou change de taille, le champ en cours reste visible dans la feuille.
  useEffect(() => {
    const actif = document.activeElement;
    if (clavier && actif instanceof HTMLElement && feuille.current?.contains(actif)) actif.scrollIntoView({ block: "nearest" });
  }, [clavier, zone.hauteur]);

  return (
    <>
      <button type="button" aria-label="Fermer" tabIndex={-1} onClick={onFermer} className="animate-fondu fixed inset-0 z-40 cursor-default bg-[var(--scrim)]" />
      <div
        className="pointer-events-none fixed inset-x-0 z-40 flex flex-col justify-end"
        // Cadre = zone visible : le bas de la feuille se pose sur le clavier.
        style={zone.hauteur ? { top: zone.haut, height: zone.hauteur } : { top: 0, bottom: 0 }}
      >
        <div
          ref={feuille}
          role="dialog"
          aria-modal="true"
          aria-label={titre}
          className="animate-monte pointer-events-auto relative mx-auto flex w-full max-w-md flex-col gap-3 overflow-y-auto overscroll-contain rounded-t-[28px] bg-card px-5 pt-2.5"
          style={{
            maxHeight: clavier ? zone.hauteur - 12 : "92dvh",
            paddingBottom: clavier ? 16 : "max(env(safe-area-inset-bottom), 20px)",
          }}
        >
          <div aria-hidden="true" className="h-[5px] w-10 flex-none self-center rounded-full bg-line" />
          <div className="-mt-0.5 flex items-center justify-between">
            <h2 className="text-[17px] font-semibold tracking-tight">{titre}</h2>
            <button
              type="button"
              onClick={onFermer}
              aria-label="Fermer"
              className="flex h-[38px] w-[38px] items-center justify-center rounded-full bg-surface active:scale-95"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          {children}
        </div>
      </div>
    </>
  );
}
