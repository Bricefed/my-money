"use client";

// Actions disponibles partout : ouvrir la feuille d'ajout (bouton +),
// modifier une dépense, afficher un message de confirmation avec « Annuler ».
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import type { Depense } from "@/lib/db";
import { AjoutDepense } from "./AjoutDepense";
import { DeplacerArgent, type OptionsTransfert } from "./DeplacerArgent";
import { ModifierDepense } from "./ModifierDepense";

interface Message {
  texte: string;
  annuler?: () => void;
}

interface Actions {
  ouvrirAjout: () => void;
  ouvrirModification: (d: Depense) => void;
  ouvrirTransfert: (options?: OptionsTransfert) => void;
  confirmer: (texte: string, annuler?: () => void) => void;
}

const Contexte = createContext<Actions | null>(null);

export function useActions(): Actions {
  const a = useContext(Contexte);
  if (!a) throw new Error("useActions doit être utilisé dans <FournisseurActions>");
  return a;
}

export function FournisseurActions({ children }: { children: React.ReactNode }) {
  const [ajout, setAjout] = useState(false);
  const [modif, setModif] = useState<Depense | null>(null);
  const [transfert, setTransfert] = useState<OptionsTransfert | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const minuteur = useRef<ReturnType<typeof setTimeout>>(undefined);

  const confirmer = useCallback((texte: string, annuler?: () => void) => {
    clearTimeout(minuteur.current);
    setMessage({ texte, annuler });
    minuteur.current = setTimeout(() => setMessage(null), annuler ? 5000 : 3000);
  }, []);
  useEffect(() => () => clearTimeout(minuteur.current), []);

  const ouvrirAjout = useCallback(() => setAjout(true), []);
  const fermerAjout = useCallback(() => setAjout(false), []);
  const fermerModif = useCallback(() => setModif(null), []);
  const ouvrirTransfert = useCallback((options: OptionsTransfert = {}) => setTransfert(options), []);
  const fermerTransfert = useCallback(() => setTransfert(null), []);

  return (
    <Contexte.Provider value={{ ouvrirAjout, ouvrirModification: setModif, ouvrirTransfert, confirmer }}>
      {children}
      {ajout && <AjoutDepense onFermer={fermerAjout} />}
      {modif && <ModifierDepense key={modif.id} depense={modif} onFermer={fermerModif} />}
      {transfert && <DeplacerArgent options={transfert} onFermer={fermerTransfert} />}
      {message && (
        <div
          role="status"
          className="animate-fondu fixed inset-x-4 z-50 mx-auto flex min-h-12 max-w-[calc(28rem-2rem)] items-center gap-2.5 rounded-2xl bg-ink py-2.5 pr-2 pl-3.5 text-sm font-medium text-ink-text shadow-[0_12px_30px_rgba(0,0,0,.22)]"
          style={{ top: "max(env(safe-area-inset-top), 14px)" }}
        >
          <span className="flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full bg-ok text-white">
            <Check size={13} strokeWidth={2.8} aria-hidden="true" />
          </span>
          <span className="flex-1 leading-snug">{message.texte}</span>
          {message.annuler && (
            <button
              type="button"
              onClick={() => {
                message.annuler?.();
                setMessage(null);
              }}
              className="min-h-9 rounded-full bg-[color-mix(in_srgb,var(--ink-text)_14%,transparent)] px-3 font-semibold"
            >
              Annuler
            </button>
          )}
        </div>
      )}
    </Contexte.Provider>
  );
}
