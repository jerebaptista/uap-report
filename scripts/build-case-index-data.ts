import { readFileSync, writeFileSync } from "node:fs";

import { toCaseIndexRows } from "../src/case-index/rows";

// Usage: tsx scripts/build-case-index-data.ts <fenomenum-cases.json> [output]
// Regenerates prisma/seed-data/case-index.json from the full Fenomenum index.
const [input, output = "prisma/seed-data/case-index.json"] = process.argv.slice(2);
if (!input) {
  throw new Error("Pass the path of fenomenum-cases.json as the first argument.");
}

const rows = toCaseIndexRows(JSON.parse(readFileSync(input, "utf8")));
const lines = rows.map((row) => `  ${JSON.stringify(row)}`).join(",\n");
writeFileSync(output, `[\n${lines}\n]\n`);
console.log(`Wrote ${rows.length} case index rows to ${output}.`);
