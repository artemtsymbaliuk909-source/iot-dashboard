const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..");
const JS_FILES = [
  "data/simulator.js",
  "data/app.js",
  "tests/simulator.test.js",
  "scripts/server.js",
  "scripts/check.js",
  "scripts/build.js",
  "scripts/clean.js"
];

let hasErrors = false;

function fail(message) {
  console.error(`[CHYBA] ${message}`);
  hasErrors = true;
}

function ok(message) {
  console.log(`[OK] ${message}`);
}

for (const relPath of JS_FILES) {
  const absPath = path.join(ROOT, relPath);
  if (!fs.existsSync(absPath)) {
    fail(`Chyba pozadovany JS subor: ${relPath}`);
    continue;
  }
  try {
    execFileSync(process.execPath, ["--check", absPath], { stdio: "pipe" });
    ok(`Syntax JS: ${relPath}`);
  } catch (err) {
    fail(`Chyba syntaxe v ${relPath}:\n${err.stderr ? err.stderr.toString() : err.message}`);
  }
}

const htmlPath = path.join(ROOT, "data", "index.html");
if (!fs.existsSync(htmlPath)) {
  fail("Chyba subor data/index.html");
} else {
  const html = fs.readFileSync(htmlPath, "utf8");
  const requiredTokens = [
    "<!DOCTYPE html>",
    "<html",
    "</html>",
    "<head>",
    "</head>",
    "<body>",
    "</body>",
    "style.css",
    "simulator.js",
    "app.js"
  ];
  const missing = requiredTokens.filter((token) => !html.includes(token));
  if (missing.length > 0) {
    fail(`Subor data/index.html neobsahuje povinne znacky: ${missing.join(", ")}`);
  } else {
    ok("Struktura HTML: data/index.html");
  }
}

const cssPath = path.join(ROOT, "data", "style.css");
if (!fs.existsSync(cssPath)) {
  fail("Chyba subor data/style.css");
} else {
  const css = fs.readFileSync(cssPath, "utf8");
  const openCount = (css.match(/\{/g) || []).length;
  const closeCount = (css.match(/\}/g) || []).length;
  if (openCount === 0 || openCount !== closeCount) {
    fail(`Nevyvazene zatvorky v data/style.css ({: ${openCount}, }: ${closeCount})`);
  } else {
    ok(`Syntax CSS: data/style.css (${openCount} pravidiel)`);
  }
}

if (hasErrors) {
  console.error("\nKontrola kodu zlyhala.");
  process.exit(1);
}

console.log("\nVsetky kontroly syntaxe prebehli uspesne.");