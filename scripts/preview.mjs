// Petit serveur statique pour tester le build (`out/`) sans dépendance.
// Usage : npm run preview  →  http://localhost:3000 (et http://<ip-du-mac>:3000 sur le Wi-Fi)
// Pour tester comme GitHub Pages : NEXT_PUBLIC_BASE_PATH=/my-money npm run build, puis
// NEXT_PUBLIC_BASE_PATH=/my-money npm run preview  →  http://localhost:3000/my-money/
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { networkInterfaces } from "node:os";
import { extname, join, normalize } from "node:path";

const ROOT = "out";
const PORT = Number(process.env.PORT) || 3000;
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

createServer(async (req, res) => {
  let url = decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname);
  if (BASE) {
    if (!url.startsWith(`${BASE}/`)) {
      res.writeHead(302, { Location: `${BASE}/` }).end();
      return;
    }
    url = url.slice(BASE.length);
  }
  let file = join(ROOT, normalize(url).replace(/^(\.\.[/\\])+/, ""));
  try {
    if ((await stat(file)).isDirectory()) file = join(file, "index.html");
  } catch {
    if (!extname(file)) file += ".html";
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, {
      "Content-Type": TYPES[extname(file)] ?? "application/octet-stream",
      "Cache-Control": file.endsWith("sw.js") ? "no-cache" : "public, max-age=0",
    });
    res.end(body);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Introuvable");
  }
}).listen(PORT, "0.0.0.0", () => {
  const ips = Object.values(networkInterfaces())
    .flat()
    .filter((i) => i && i.family === "IPv4" && !i.internal)
    .map((i) => `http://${i.address}:${PORT}`);
  console.log(`My Money (build) → http://localhost:${PORT}${BASE}/  ${ips.map((ip) => ip + BASE + "/").join("  ")}`);
});
