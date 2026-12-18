const fs = require("node:fs");
const path = require("node:path");

const DIST_DIR = path.resolve(__dirname, "..", "dist");

if (fs.existsSync(DIST_DIR)) {
  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  console.log("Adresar dist/ bol odstraneny.");
} else {
  console.log("Adresar dist/ neexistuje, nie je co cistit.");
}