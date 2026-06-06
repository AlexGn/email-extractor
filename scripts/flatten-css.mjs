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

// Step 1: Remove @layer properties block entirely (it's just Tailwind internal property init)
css = css.replace(/@layer\s+properties\{[\s\S]*?\}\}\}/g, "");

// Step 2: Remove @supports wrappers - find @supports ... { and remove it but keep content
// We'll do this by finding matching braces
function stripAtRules(css) {
  const atRules = ['@layer', '@supports', '@media'];
  let result = css;

  for (const rule of atRules) {
    let idx = result.indexOf(rule);
    while (idx !== -1) {
      // Find the opening brace
      const braceIdx = result.indexOf('{', idx);
      if (braceIdx === -1) break;

      // Find matching closing brace
      let depth = 1;
      let endIdx = braceIdx + 1;
      while (depth > 0 && endIdx < result.length) {
        if (result[endIdx] === '{') depth++;
        else if (result[endIdx] === '}') depth--;
        endIdx++;
      }

      // Extract content without the wrapper
      const content = result.substring(braceIdx + 1, endIdx - 1);
      result = result.substring(0, idx) + content + result.substring(endIdx);

      idx = result.indexOf(rule);
    }
  }

  return result;
}

let flatCss = stripAtRules(css);

// Clean up: remove any @layer theme; or @layer utilities; declarations
flatCss = flatCss.replace(/@layer\s+(theme|utilities|base|components)\s*;/g, "");

// Clean up extra whitespace
flatCss = flatCss.replace(/\n\s*\n/g, "\n");

// Rebuild HTML
const newHtml = html.replace(/<style>[\s\S]*?<\/style>/, `<style>\n${flatCss}\n</style>`);

writeFileSync(htmlPath, newHtml);
console.log("✅ Flattened CSS - removed @layer/@supports wrappers");
console.log("Original size:", css.length, "chars");
console.log("Flattened size:", flatCss.length, "chars");
