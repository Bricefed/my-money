# My Money

Budget personnel par enveloppes, en PWA. Aucun compte, aucun serveur, aucune API :
toutes les données restent dans IndexedDB sur l'appareil.

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Développement sur http://localhost:3000 (sans service worker) |
| `npm run dev:mobile` | Idem, accessible depuis le téléphone sur le même Wi-Fi |
| `npm run build` | Export statique dans `out/` + service worker `out/sw.js` |
| `npm run preview` | Sert `out/` sur le port 3000 (test du hors ligne) |
| `npm run icons` | Régénère les icônes de `public/icons/` |

## Mise en ligne

Chaque envoi sur `main` publie l'app sur **https://bricefed.github.io/my-money/**
(GitHub Actions, `.github/workflows/deploy.yml`). Seul le code est publié :
les données restent dans le navigateur de chaque appareil.

Tester en local comme sur GitHub Pages :

```bash
NEXT_PUBLIC_BASE_PATH=/my-money npm run build && NEXT_PUBLIC_BASE_PATH=/my-money npm run preview
```

## Organisation

- `src/app/` : écrans (App Router, export statique, `trailingSlash`)
- `src/components/` : composants partagés (barre de navigation…)
- `src/lib/db.ts` : base Dexie et modèle de données (montants en centimes)
- `src/lib/money.ts` : format « 1 325,00 € » et lecture des montants
- `src/sw.ts` + `scripts/build-sw.mjs` : service worker Serwist (précache de tout `out/`)

## Données personnelles

`depart.json`, les relevés (`*.xlsx`) et les sauvegardes JSON sont exclus de git
(voir `.gitignore`). La télémétrie de Next.js est coupée dans les scripts npm.
