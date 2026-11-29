/// <reference lib="webworker" />
// Service worker : met en cache toute l'app (pages, JS, CSS, icônes) à l'installation,
// pour qu'elle s'ouvre et fonctionne sans réseau. Aucune donnée ne part vers internet :
// les données de budget sont dans IndexedDB, jamais dans ce cache.
import { Serwist, type PrecacheEntry } from "serwist";

declare const self: ServiceWorkerGlobalScope & {
  // Remplacé au build par la liste des fichiers de `out/` (scripts/build-sw.mjs).
  __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
};

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  precacheOptions: {
    cleanupOutdatedCaches: true,
    // Les navigations internes de Next ajoutent « ?_rsc=… » : on sert le fichier en cache quand même.
    ignoreURLParametersMatching: [/.*/],
  },
  skipWaiting: true,
  clientsClaim: true,
  disableDevLogs: true,
});

serwist.addEventListeners();
