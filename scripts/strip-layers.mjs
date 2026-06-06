import { readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { fileURLToPath } from "url";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const buildDir = join(__dirname, "..", ".output/chrome-mv3");
const htmlPath = join(buildDir, "popup.html");

let html = readFileSync(htmlPath, "utf-8");

// Extract CSS from style tags
const styleMatch = html.match(/<style>([\s\S]*?)<\/style>/);
if (!styleMatch) {
  console.error("No style tag found");
  process.exit(1);
}

let css = styleMatch[1];

// Remove @layer properties block (it's just property initialization)
css = css.replace(/@layer properties\{[\s\S]*?\}\}/g, "");

// Remove @supports wrappers but keep inner content
css = css.replace(/@supports\s*\([^)]*\)\s*\{/g, "");
// Close the supports braces - this is tricky, let's use a different approach

// Better: just remove all @layer declarations and keep the inner rules
// Remove @layer X { ... } wrappers
css = css.replace(/@layer\s+\w+\s*\{/g, "");
// Now we have unbalanced braces - need to remove the matching closing braces
// Simple approach: remove all @layer, @supports, and extra braces at top level

// Even simpler: use a regex to find all actual CSS rules and rebuild
css = css.replace(/@layer\s+\w+\s*\{/g, "");
css = css.replace(/@supports\s*\([^)]*\)\s*\{/g, "");

// Remove the extra closing braces that were matching @layer/@supports
// This is a hack: count braces and remove excess
let depth = 0;
let result = "";
for (const char of css) {
  if (char === "{") {
    depth++;
    result += char;
  } else if (char === "}") {
    if (depth > 0) {
      depth--;
      result += char;
    }
    // else skip extra closing brace
  } else {
    result += char;
  }
}
css = result;

// Clean up any remaining @rules
css = css.replace(/@layer\s+\w+\s*;/g, "");

// Rebuild HTML
const newHtml = html.replace(/<style>[\s\S]*?<\/style>/, `<style>\n${css}\n</style>`);

writeFileSync(htmlPath, newHtml);
console.log("✅ Stripped @layer/@supports from CSS");
console.log("CSS size:", css.length, "chars");
