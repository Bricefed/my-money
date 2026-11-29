import type { Theme } from "./db";

/** Copie du thème dans le navigateur, lue avant l'affichage pour éviter un flash blanc. */
export const CLE_THEME = "mm-theme";

const COULEURS_BARRE = { clair: "#f4f4f6", sombre: "#0b0c10" };

/** Applique le thème à la page : <html data-theme="clair|sombre">, ou rien pour suivre le système. */
export function appliquerTheme(theme: Theme) {
  const html = document.documentElement;
  if (theme === "systeme") delete html.dataset.theme;
  else html.dataset.theme = theme;
  // Couleur de la barre d'état sur téléphone.
  const sombre = theme === "sombre" || (theme === "systeme" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", sombre ? COULEURS_BARRE.sombre : COULEURS_BARRE.clair));
  try {
    localStorage.setItem(CLE_THEME, theme);
  } catch {}
}

/** Script en ligne exécuté avant le premier affichage. */
export const SCRIPT_THEME = `try{var t=localStorage.getItem("${CLE_THEME}");if(t==="clair"||t==="sombre")document.documentElement.dataset.theme=t}catch(e){}`;
