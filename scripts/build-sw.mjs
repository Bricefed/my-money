// Après `next build` : compile src/sw.ts puis y injecte la liste de tous les
// fichiers de `out/` à mettre en cache (versionnés par empreinte).
import { build } from "esbuild";
import { injectManifest } from "@serwist/build";
import { rmSync } from "node:fs";

const TMP = ".sw-tmp/sw.js";

await build({
  entryPoints: ["src/sw.ts"],
  outfile: TMP,
  bundle: true,
  format: "iife",
  target: "es2020",
  minify: true,
  logLevel: "warning",
});

const { count, size, warnings } = await injectManifest({
  swSrc: TMP,
  swDest: "out/sw.js",
  globDirectory: "out",
  globPatterns: ["**/*.{html,txt,js,css,png,ico,svg,woff2,webmanifest}"],
  globIgnores: ["sw.js"],
  // Les fichiers de _next/static ont déjà une empreinte dans leur nom.
  dontCacheBustURLsMatching: /^_next\/static\//,
  maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
});

rmSync(".sw-tmp", { recursive: true, force: true });
for (const w of warnings) console.warn("⚠", w);
console.log(`Service worker : ${count} fichiers mis en cache (${(size / 1024).toFixed(0)} Ko) → out/sw.js`);
