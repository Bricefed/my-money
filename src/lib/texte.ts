/** « Électricité EDF » → « electricite-edf » */
export function slug(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Identifiant lisible, unique parmi `existants` : « loyer », « loyer-2 »… */
export function idUnique(base: string, existants: Iterable<string>): string {
  const pris = new Set(existants);
  const racine = slug(base) || "element";
  let id = racine;
  for (let i = 2; pris.has(id); i++) id = `${racine}-${i}`;
  return id;
}

/** Mot-clé de relevé déduit d'un nom : « Électricité » → « ELECTRICITE » */
export function motCleDepuisNom(nom: string): string {
  return slug(nom).replace(/-/g, " ").toUpperCase();
}
