/** Remove .next para recuperar de cache corrompido (500, MODULE_NOT_FOUND em chunks). */
const fs = require("fs");
const path = require("path");
const dir = path.join(process.cwd(), ".next");
try {
  fs.rmSync(dir, { recursive: true, force: true });
  console.log("Removido:", dir);
} catch (e) {
  console.warn("clean-next:", e.message);
}
