import { readFileSync, writeFileSync } from "fs";
import { join } from "path";

const popupPath = join(process.cwd(), ".output/chrome-mv3/popup.html");
let html = readFileSync(popupPath, "utf-8");

// Remove crossorigin attributes that break in Chrome extensions
html = html.replace(/ crossorigin/g, "");

// Ensure relative paths (not root-relative)
html = html.replace(/src="\/chunks\//g, 'src="chunks/');
html = html.replace(/href="\/assets\//g, 'href="assets/');

writeFileSync(popupPath, html);
console.log("✅ Fixed popup.html for Chrome extension");
