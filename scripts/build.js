const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT, "data");
const DIST_DIR = path.join(ROOT, "dist");
const WEB_FILES = ["index.html", "style.css", "simulator.js", "app.js"];

fs.rmSync(DIST_DIR, { recursive: true, force: true });
fs.mkdirSync(DIST_DIR, { recursive: true });

const copiedFiles = [];

for (const fileName of WEB_FILES) {
  const src = path.join(DATA_DIR, fileName);
  const dest = path.join(DIST_DIR, fileName);

  if (!fs.existsSync(src)) {
    console.error(`[CHYBA] Chyba zdrojovy subor: data/${fileName}`);
    process.exit(1);
  }

  fs.copyFileSync(src, dest);
  const stats = fs.statSync(dest);
  copiedFiles.push({ file: fileName, bytes: stats.size });
}

const manifest = {
  project: "Inteligentny sklenik - IoT Web Dashboard",
  target: "ESP8266 (LittleFS)",
  builtAt: new Date().toISOString(),
  files: copiedFiles
};

fs.writeFileSync(
  path.join(DIST_DIR, "build-manifest.json"),
  JSON.stringify(manifest, null, 2) + "\n",
  "utf8"
);

console.log(`Build uspesny: ${copiedFiles.length} webovych suborov pripravenych v dist/`);