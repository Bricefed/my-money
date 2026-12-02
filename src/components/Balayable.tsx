"use client";

import { useRef, useState } from "react";
import { Trash } from "lucide-react";

const SEUIL = 96; // px à glisser pour supprimer

/**
 * Ligne qu'on peut glisser vers la gauche pour la supprimer.
 * Le défilement vertical reste natif (touch-action: pan-y) ; un appui simple reste un appui.
 */
export function Balayable({ onSupprimer, children }: { onSupprimer: () => void; children: React.ReactNode }) {
  const [decalage, setDecalage] = useState(0);
  const [glisse, setGlisse] = useState(false);
  const [partie, setPartie] = useState(false);
  const depart = useRef<{ x: number; y: number } | null>(null);
  const aGlisse = useRef(false);

  const finir = () => {
    depart.current = null;
    setGlisse(false);
    if (decalage <= -SEUIL) {
      setPartie(true);
      setTimeout(onSupprimer, 180);
    } else setDecalage(0);
  };

  return (
    <div className="relative overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0 flex items-center justify-end gap-2 bg-over pr-5 text-[15px] font-semibold text-white">
        <Trash size={18} />
        Supprimer
      </div>
      <div
        className="relative bg-card"
        style={{
          touchAction: "pan-y",
          transform: partie ? "translateX(-100%)" : `translateX(${decalage}px)`,
          transition: glisse ? "none" : "transform .18s ease",
        }}
        onPointerDown={(e) => {
          depart.current = { x: e.clientX, y: e.clientY };
          aGlisse.current = false;
        }}
        onPointerMove={(e) => {
          if (!depart.current) return;
          const dx = e.clientX - depart.current.x;
          const dy = e.clientY - depart.current.y;
          if (!aGlisse.current) {
            if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
            aGlisse.current = true;
            setGlisse(true);
            e.currentTarget.setPointerCapture(e.pointerId);
          }
          setDecalage(Math.min(0, dx));
        }}
        onPointerUp={finir}
        onPointerCancel={() => {
          depart.current = null;
          setGlisse(false);
          setDecalage(0);
        }}
        // Après un glissement, on n'ouvre pas la ligne.
        onClickCapture={(e) => {
          if (aGlisse.current) {
            e.stopPropagation();
            e.preventDefault();
            aGlisse.current = false;
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}
