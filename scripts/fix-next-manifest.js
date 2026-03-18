/**
 * Corrige ENOENT: cria diretórios e manifests que o Next.js 15 (e Turbopack) espera.
 * - .next/server/pages/_app/build-manifest.json e pages-manifest.json
 * - .next/static/development (para _buildManifest.js.tmp* no dev)
 */
const fs = require("fs");
const path = require("path");

const root = path.join(process.cwd(), ".next");

const appDir = path.join(root, "server", "pages", "_app");
const appFiles = [
  path.join(appDir, "build-manifest.json"),
  path.join(appDir, "pages-manifest.json"),
];

const staticDevDir = path.join(root, "static", "development");

try {
  if (!fs.existsSync(appDir)) fs.mkdirSync(appDir, { recursive: true });
  /** Só cria stubs se o ficheiro NÃO existir — sobrescrever com {} a cada `npm run dev` corrompia o .next (500, chunks em falta). */
  for (const file of appFiles) {
    if (!fs.existsSync(file)) {
      fs.writeFileSync(file, "{}", { encoding: "utf8" });
      console.log("OK (criado):", file);
    }
  }
  if (!fs.existsSync(staticDevDir)) {
    fs.mkdirSync(staticDevDir, { recursive: true });
    console.log("OK:", staticDevDir);
  }
} catch (e) {
  console.warn("fix-next-manifest:", e.message);
}
