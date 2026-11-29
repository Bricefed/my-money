"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
import { useActions } from "./Actions";
import { classesBouton } from "./ui";
import { dateCourte } from "@/lib/dates";
import { ErreurSauvegarde, lireSauvegarde, restaurer } from "@/lib/sauvegarde";

/** Bouton « Restaurer une sauvegarde » : lit le fichier, demande confirmation, remplace les données. */
export function RestaurerSauvegarde({ libelle = "Restaurer une sauvegarde", className }: { libelle?: string; className?: string }) {
  const { confirmer } = useActions();
  const [erreur, setErreur] = useState<string | null>(null);

  const choisir = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setErreur(null);
    try {
      const s = lireSauvegarde(await f.text());
      const nb = s.donnees.depenses?.length ?? 0;
      const ok = window.confirm(
        `Restaurer la sauvegarde du ${dateCourte(s.exporteeLe.slice(0, 10))} (${nb} dépense${nb > 1 ? "s" : ""}) ?\n\n` +
          "Toutes les données actuelles de cet appareil seront remplacées. Cette action ne peut pas être annulée.",
      );
      if (!ok) return;
      await restaurer(s);
      confirmer("Sauvegarde restaurée");
    } catch (err) {
      setErreur(err instanceof ErreurSauvegarde ? err.message : "Impossible de lire ce fichier.");
    }
  };

  return (
    <>
      <label className={`${className ?? classesBouton.secondaire} cursor-pointer focus-within:outline-2 focus-within:outline-accent`}>
        <Upload size={18} aria-hidden="true" />
        {libelle}
        <input type="file" accept=".json,application/json" onChange={choisir} className="sr-only" />
      </label>
      {erreur && (
        <p role="alert" className="text-[13px] text-over-text">
          {erreur}
        </p>
      )}
    </>
  );
}
