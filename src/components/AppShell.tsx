"use client";

import { FournisseurMessage } from "./Message";
import { BottomNav } from "./BottomNav";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <FournisseurMessage>
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
        <main
          className="flex flex-1 flex-col px-6 pt-[max(env(safe-area-inset-top),20px)]"
          style={{ paddingBottom: "calc(100px + env(safe-area-inset-bottom))" }}
        >
          {children}
        </main>
        <BottomNav />
      </div>
    </FournisseurMessage>
  );
}
