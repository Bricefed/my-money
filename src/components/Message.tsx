"use client";

// Petit message en haut de l'écran (« Dépense ajoutée »), avec « Annuler » si possible.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useZoneVisible } from "./useZoneVisible";

interface Message {
  texte: string;
  annuler?: () => void;
}

type Afficher = (texte: string, annuler?: () => void) => void;

const Contexte = createContext<Afficher>(() => {});

export const useMessage = () => useContext(Contexte);

export function FournisseurMessage({ children }: { children: React.ReactNode }) {
  const [message, setMessage] = useState<Message | null>(null);
  const minuteur = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Clavier ouvert, iOS fait défiler la page : le message suit le haut de la zone visible.
  const { haut } = useZoneVisible();

  const afficher = useCallback<Afficher>((texte, annuler) => {
    clearTimeout(minuteur.current);
    setMessage({ texte, annuler });
    minuteur.current = setTimeout(() => setMessage(null), annuler ? 5000 : 2500);
  }, []);
  useEffect(() => () => clearTimeout(minuteur.current), []);

  return (
    <Contexte.Provider value={afficher}>
      {children}
      {message && (
        <div
          role="status"
          className="animate-fondu fixed inset-x-4 z-50 mx-auto flex min-h-12 max-w-[calc(28rem-2rem)] items-center gap-3 rounded-2xl bg-fg py-2 pr-2 pl-4 text-[15px] font-medium text-bg shadow-[0_12px_30px_rgba(0,0,0,.18)]"
          style={{ top: haut ? haut + 14 : "max(env(safe-area-inset-top), 14px)" }}
        >
          <span className="flex-1">{message.texte}</span>
          {message.annuler && (
            <button
              type="button"
              onClick={() => {
                message.annuler?.();
                setMessage(null);
              }}
              className="min-h-9 rounded-xl px-3 font-semibold underline underline-offset-4"
            >
              Annuler
            </button>
          )}
        </div>
      )}
    </Contexte.Provider>
  );
}
