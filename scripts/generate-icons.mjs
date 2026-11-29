// Génère les icônes PNG de l'app (portefeuille blanc sur dégradé bleu nuit),
// sans aucune dépendance : dessin par champs de distance + encodage PNG maison.
// Usage : node scripts/generate-icons.mjs
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

const OUT = "public/icons";

// --- Formes (coordonnées dans le carré 24×24 de l'icône « wallet ») ---
const segment = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
};
const roundRect = (px, py, x, y, w, h, r) => {
  const cx = x + w / 2, cy = y + h / 2;
  const qx = Math.abs(px - cx) - w / 2 + r, qy = Math.abs(py - cy) - h / 2 + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
};
const quarterArc = (px, py, cx, cy, r) => {
  // quart de cercle haut-gauche (de (cx-r, cy) à (cx, cy-r))
  if (px <= cx && py <= cy) return Math.abs(Math.hypot(px - cx, py - cy) - r);
  return Math.min(Math.hypot(px - (cx - r), py - cy), Math.hypot(px - cx, py - (cy - r)));
};
const STROKE = 1.75 / 2;
const walletDistance = (x, y) =>
  Math.min(
    Math.abs(roundRect(x, y, 4, 8, 16.5, 11.5, 2.5)) - STROKE,
    quarterArc(x, y, 6.5, 7.5, 2.5) - STROKE,
    segment(x, y, 6.5, 5, 18, 5) - STROKE,
    segment(x, y, 18, 5, 18, 8) - STROKE,
    segment(x, y, 16, 13.75, 17.5, 13.75) - STROKE,
  );

// --- Rendu ---
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const STOPS = [[0, hex("#060A2C")], [0.45, hex("#0C1468")], [1, hex("#1A2AD0")]];
const gradient = (t) => {
  for (let i = 1; i < STOPS.length; i++) {
    const [t1, c1] = STOPS[i];
    const [t0, c0] = STOPS[i - 1];
    if (t <= t1) return c0.map((v, k) => v + ((c1[k] - v) * (t - t0)) / (t1 - t0));
  }
  return STOPS.at(-1)[1];
};

/** glyphRatio : part de la largeur occupée par le portefeuille (petite pour les icônes « maskable »). */
function render(size, glyphRatio) {
  const px = Buffer.alloc(size * size * 4);
  const scale = (size * glyphRatio) / 16.5; // le portefeuille fait ~16,5 unités de large
  const offset = size / 2 - 12.25 * scale; // centre visuel du dessin ≈ (12.25, 12.25)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const t = (x + (size - y)) / (2 * size); // diagonale bas-gauche → haut-droite
      const bg = gradient(t);
      const gx = (x + 0.5 - offset) / scale, gy = (y + 0.5 - offset) / scale;
      const d = walletDistance(gx, gy) * scale; // distance en pixels
      const a = Math.max(0, Math.min(1, 0.5 - d)); // anticrénelage
      const i = (y * size + x) * 4;
      px[i] = Math.round(bg[0] + (255 - bg[0]) * a);
      px[i + 1] = Math.round(bg[1] + (255 - bg[1]) * a);
      px[i + 2] = Math.round(bg[2] + (255 - bg[2]) * a);
      px[i + 3] = 255;
    }
  }
  return encodePng(size, px);
}

// --- Encodage PNG ---
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};
function encodePng(size, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // 8 bits par canal
  header[9] = 6; // RGBA
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0; // pas de filtre
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

mkdirSync(OUT, { recursive: true });
const files = {
  "icon-192.png": render(192, 0.56),
  "icon-512.png": render(512, 0.56),
  "icon-maskable-512.png": render(512, 0.44), // zone sûre Android : cercle de 80 %
  "apple-touch-icon.png": render(180, 0.52),
  // iOS cherche aussi ces deux fichiers à la racine du site.
  "../apple-touch-icon.png": render(180, 0.52),
  "../apple-touch-icon-precomposed.png": render(180, 0.52),
  "favicon-32.png": render(32, 0.7),
};
for (const [name, png] of Object.entries(files)) writeFileSync(`${OUT}/${name}`, png);
console.log(`Icônes écrites dans ${OUT} : ${Object.keys(files).join(", ")}`);
