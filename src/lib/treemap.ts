// Treemap « carré » (algorithme squarified) : chaque rectangle a une aire
// proportionnelle à sa valeur, en restant le plus proche possible d'un carré.

export interface Case<T> {
  element: T;
  x: number;
  y: number;
  l: number;
  h: number;
}

/** Pire rapport largeur/hauteur d'une rangée d'aires posée le long d'un côté de longueur « cote ». */
function pire(rangee: number[], cote: number): number {
  const s = rangee.reduce((a, b) => a + b, 0);
  const max = Math.max(...rangee);
  const min = Math.min(...rangee);
  return Math.max((cote * cote * max) / (s * s), (s * s) / (cote * cote * min));
}

/** Place les éléments (triés du plus grand au plus petit) dans un rectangle largeur × hauteur. */
export function treemap<T>(elements: T[], valeur: (e: T) => number, largeur: number, hauteur: number): Case<T>[] {
  const tries = elements.filter((e) => valeur(e) > 0).sort((a, b) => valeur(b) - valeur(a));
  const total = tries.reduce((t, e) => t + valeur(e), 0);
  if (!total) return [];
  const aires = tries.map((e) => (valeur(e) / total) * largeur * hauteur);

  const cases: Case<T>[] = [];
  let x = 0;
  let y = 0;
  let l = largeur;
  let h = hauteur;
  let i = 0;
  while (i < aires.length) {
    const cote = Math.min(l, h);
    // On ajoute des éléments à la rangée tant que ça améliore les proportions.
    let j = i + 1;
    while (j < aires.length && pire(aires.slice(i, j + 1), cote) <= pire(aires.slice(i, j), cote)) j++;
    const rangee = aires.slice(i, j);
    const epaisseur = rangee.reduce((a, b) => a + b, 0) / cote;
    let pos = 0;
    rangee.forEach((aire, k) => {
      const long = aire / epaisseur;
      cases.push(
        l >= h
          ? { element: tries[i + k], x, y: y + pos, l: epaisseur, h: long }
          : { element: tries[i + k], x: x + pos, y, l: long, h: epaisseur },
      );
      pos += long;
    });
    if (l >= h) {
      x += epaisseur;
      l -= epaisseur;
    } else {
      y += epaisseur;
      h -= epaisseur;
    }
    i = j;
  }
  return cases;
}
