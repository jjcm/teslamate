/**
 * Subsets the Material Design Icons webfont to the glyphs this app actually
 * uses. The full font ships ~7,400 icons (~400KB woff2); the app references a
 * few dozen. Icon usage is collected by scanning the templates and JS for
 * `mdi-<name>` classes, so adding an icon just works on the next build.
 *
 * Output: fonts/mdi-subset.woff2 (imported from css/app.scss).
 */
const fs = require("fs");
const path = require("path");
const subsetFont = require("subset-font");

const ASSETS_DIR = path.resolve(__dirname, "..");
const REPO_DIR = path.resolve(ASSETS_DIR, "..");
const SCAN_DIRS = [path.join(REPO_DIR, "lib"), path.join(ASSETS_DIR, "js")];
const SCAN_EXTENSIONS = new Set([".ex", ".exs", ".heex", ".eex", ".js"]);
const VARIABLES_SCSS = path.join(
  ASSETS_DIR,
  "node_modules/@mdi/font/scss/_variables.scss",
);
const SOURCE_FONT = path.join(
  ASSETS_DIR,
  "node_modules/@mdi/font/fonts/materialdesignicons-webfont.ttf",
);
const TARGET_FONT = path.join(ASSETS_DIR, "fonts/mdi-subset.woff2");

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (SCAN_EXTENSIONS.has(path.extname(entry.name))) yield full;
  }
}

function collectUsedIconNames() {
  const used = new Set();
  for (const dir of SCAN_DIRS) {
    for (const file of walk(dir)) {
      const text = fs.readFileSync(file, "utf8");
      for (const match of text.matchAll(/mdi-([a-z0-9-]+)/g)) {
        used.add(match[1]);
      }
    }
  }
  return used;
}

function parseIconCodepoints() {
  const scss = fs.readFileSync(VARIABLES_SCSS, "utf8");
  const map = new Map();
  for (const match of scss.matchAll(/"([a-z0-9-]+)":\s*(F[0-9A-F]{4,5})/g)) {
    map.set(match[1], parseInt(match[2], 16));
  }
  return map;
}

async function main() {
  const codepoints = parseIconCodepoints();
  const icons = [...collectUsedIconNames()].filter((name) =>
    codepoints.has(name),
  );

  if (icons.length === 0) {
    throw new Error("no mdi icons found in the codebase — scan is broken");
  }

  const text = icons
    .map((name) => String.fromCodePoint(codepoints.get(name)))
    .join("");

  const subset = await subsetFont(fs.readFileSync(SOURCE_FONT), text, {
    targetFormat: "woff2",
  });

  fs.mkdirSync(path.dirname(TARGET_FONT), { recursive: true });
  fs.writeFileSync(TARGET_FONT, subset);
  console.log(
    `[+] MDI subset: ${icons.length} icons, ${(subset.length / 1024).toFixed(1)}KB woff2`,
  );
}

main().catch((err) => {
  console.error("[-] MDI subset failed:", err.message);
  process.exit(1);
});
