# My Money

Ce qu'il te reste jusqu'à la prochaine paye, en PWA. Aucun compte, aucun serveur,
aucune API : toutes les données restent dans IndexedDB sur l'appareil.

## Principe

- Une **période** va d'une paye (incluse) à la suivante (exclue), selon le jour de paye.
- **Disponible** = paye − total des frais fixes − dépenses de la période.
- **Budget du jour** = disponible ÷ jours restants avant la prochaine paye (aujourd'hui compris).
- Ce qui reste à la fin de la période est le **bénéfice** de la période.

4 onglets : Accueil, Frais fixes (treemap ou liste), Dépenses, Ajout
(dépense, frais fixe, paye, sauvegarde et restauration JSON).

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
- `src/components/` : composants partagés (barre de navigation, formulaires, calendrier…)
- `src/lib/db.ts` : base Dexie, modèle de données (montants en centimes) et migration
  depuis l'ancienne version à enveloppes
- `src/lib/periode.ts` : période de paye, disponible, budget du jour
- `src/lib/treemap.ts` : disposition du treemap des frais fixes
- `src/lib/sauvegarde.ts` : sauvegarde et restauration JSON
- `src/lib/money.ts` : format « 1 325,00 € » et lecture des montants
- `src/sw.ts` + `scripts/build-sw.mjs` : service worker Serwist (précache de tout `out/`)

## Données personnelles

`depart.json`, les relevés (`*.xlsx`) et les sauvegardes JSON restent exclus de git
(voir `.gitignore`). La télémétrie de Next.js est coupée dans les scripts npm.
