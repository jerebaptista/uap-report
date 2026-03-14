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
  for (const file of appFiles) {
    fs.writeFileSync(file, "{}", { encoding: "utf8", flag: "w" });
    console.log("OK:", file);
  }
  if (!fs.existsSync(staticDevDir)) {
    fs.mkdirSync(staticDevDir, { recursive: true });
    console.log("OK:", staticDevDir);
  }
} catch (e) {
  console.warn("fix-next-manifest:", e.message);
}
