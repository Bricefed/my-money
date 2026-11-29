"use client";

import { useEffect } from "react";
import { chemin } from "@/lib/chemin";
import { demanderStockagePersistant } from "@/lib/db";

/** Enregistre le service worker (build de production uniquement) pour le hors ligne. */
export function RegisterServiceWorker() {
  useEffect(() => {
    void demanderStockagePersistant();
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      // En dev, un service worker laissé par `npm run preview` sur le même port servirait l'ancien build.
      void navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
      return;
    }
    navigator.serviceWorker.register(chemin("/sw.js"), { scope: chemin("/") }).catch((err) => {
      console.error("Service worker non enregistré :", err);
    });
  }, []);
  return null;
}
