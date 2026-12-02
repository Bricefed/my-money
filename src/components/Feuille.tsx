"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

/** Feuille qui monte du bas de l'écran (ajout, modification…). Échap ou toucher le fond la ferme. */
export function Feuille({
  titre,
  onFermer,
  children,
}: {
  titre: string;
  onFermer: () => void;
  children: React.ReactNode;
}) {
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

  return (
    <div className="fixed inset-0 z-40 flex flex-col justify-end">
      <button
        type="button"
        aria-label="Fermer"
        tabIndex={-1}
        onClick={onFermer}
        className="animate-fondu absolute inset-0 cursor-default bg-[var(--scrim)]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titre}
        className="animate-monte relative mx-auto flex max-h-[92dvh] w-full max-w-md flex-col gap-3 overflow-y-auto rounded-t-[28px] bg-bg px-5 pt-2.5"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 20px)" }}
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
  );
}
