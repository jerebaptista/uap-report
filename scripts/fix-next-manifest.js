/**
 * Corrige ENOENT: cria .next/server/pages/_app/build-manifest.json e pages-manifest.json
 * (Next.js 15 com só App Router às vezes espera esses arquivos do Pages Router.)
 */
const fs = require("fs");
const path = require("path");

const dir = path.join(process.cwd(), ".next", "server", "pages", "_app");
const files = [
  path.join(dir, "build-manifest.json"),
  path.join(dir, "pages-manifest.json"),
];

try {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  for (const file of files) {
    fs.writeFileSync(file, "{}", { encoding: "utf8", flag: "w" });
    console.log("OK:", file);
  }
} catch (e) {
  console.warn("fix-next-manifest:", e.message);
}
