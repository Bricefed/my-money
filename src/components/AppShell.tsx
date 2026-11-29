"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { appliquerTheme } from "@/lib/theme";
import { FournisseurActions } from "./Actions";
import { BottomNav } from "./BottomNav";

const BIENVENUE = "/bienvenue";

/**
 * Tant que le premier lancement n'est pas terminé, toute page renvoie vers /bienvenue
 * (sans barre de navigation). Ensuite, /bienvenue renvoie vers l'accueil.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  // undefined = lecture en cours, null = rien d'enregistré
  const reglages = useLiveQuery(async () => (await db.reglages.get("app")) ?? null);

  const installee = !!reglages?.installeeLe;
  const surBienvenue = pathname.startsWith(BIENVENUE);
  const mauvaisePage = reglages !== undefined && installee === surBienvenue;

  const theme = reglages?.theme ?? "systeme";
  useEffect(() => {
    if (reglages !== undefined) appliquerTheme(theme);
  }, [reglages, theme]);

  useEffect(() => {
    if (mauvaisePage) router.replace(installee ? "/" : `${BIENVENUE}/`);
  }, [mauvaisePage, installee, router]);

  if (reglages === undefined || mauvaisePage) return null;

  return (
    <FournisseurActions>
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <main
        className="flex flex-1 flex-col px-4 pt-[max(env(safe-area-inset-top),16px)]"
        style={{ paddingBottom: surBienvenue ? undefined : "calc(96px + env(safe-area-inset-bottom))" }}
      >
        {children}
      </main>
      {!surBienvenue && <BottomNav />}
    </div>
    </FournisseurActions>
  );
}
