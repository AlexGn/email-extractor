import { readFileSync, writeFileSync, readdirSync } from "fs";
import { join } from "path";
import { fileURLToPath } from "url";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const buildDir = join(__dirname, "..", ".output/chrome-mv3");
const assetsDir = join(buildDir, "assets");

// Find the CSS file dynamically
const cssFiles = readdirSync(assetsDir).filter((f) => f.endsWith(".css"));
if (cssFiles.length === 0) {
  console.error("❌ No CSS file found in assets/");
  process.exit(1);
}

const cssFileName = cssFiles[0];
const cssPath = join(assetsDir, cssFileName);
const htmlPath = join(buildDir, "popup.html");

const css = readFileSync(cssPath, "utf-8");

// Find JS file dynamically
const chunksDir = join(buildDir, "chunks");
const jsFiles = readdirSync(chunksDir).filter((f) => f.endsWith(".js") && f.startsWith("popup-"));
const jsFileName = jsFiles.length > 0 ? jsFiles[0] : "popup.js";

const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=380, initial-scale=1.0">
    <title>Email Extractor</title>
    <style>
${css}
    </style>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="chunks/${jsFileName}"></script>
  </body>
</html>`;

writeFileSync(htmlPath, html);
console.log(`✅ Inlined ${cssFileName} into popup.html (${css.length} chars)`);
