import type { NextConfig } from "next";
import { networkInterfaces } from "node:os";

// En dev, le téléphone ouvre l'app via l'adresse IP du Mac sur le réseau local
// (elle change selon le Wi-Fi ou le partage de connexion) : on autorise ces IP.
const ipsDuMac = Object.values(networkInterfaces())
  .flat()
  .filter((i) => i && i.family === "IPv4" && !i.internal)
  .map((i) => i!.address);

// Application 100 % côté client : export statique dans `out/`,
// sans serveur, sans API. Le service worker est généré après le build
// (voir scripts/build-sw.mjs).
const nextConfig: NextConfig = {
  output: "export",
  // Sous-dossier de mise en ligne (« /my-money » sur GitHub Pages), vide en local.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  // `/budget/` → `out/budget/index.html` : fonctionne sur n'importe quel hébergement statique.
  trailingSlash: true,
  images: { unoptimized: true },
  allowedDevOrigins: ipsDuMac,
  turbopack: {
    // Évite que Next remonte jusqu'au dossier personnel pour trouver la racine du projet.
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
