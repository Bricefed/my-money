/**
 * Sous-dossier de mise en ligne : « /my-money » sur GitHub Pages, vide en local.
 * Défini au build par NEXT_PUBLIC_BASE_PATH (voir .github/workflows/deploy.yml).
 * Les <Link> et le routeur l'ajoutent tout seuls ; ce préfixe ne sert qu'aux
 * adresses écrites à la main (manifest, icônes, service worker).
 */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const chemin = (p: string) => `${BASE}${p}`;
