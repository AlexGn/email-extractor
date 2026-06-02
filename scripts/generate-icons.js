#!/usr/bin/env node
/**
 * Generate PNG icons from the source SVG at public/icon.svg.
 * Outputs to public/icon/{16,32,48,128}.png.
 * Requires `sharp` to be installed:
 *   npm install -D sharp
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SVG_PATH = resolve(process.cwd(), "public/icon.svg");
const OUT_DIR = resolve(process.cwd(), "public/icon");
const SIZES = [16, 32, 48, 128];

async function main() {
  let sharp;
  try {
    sharp = (await import("sharp")).default;
  } catch {
    console.error("ERROR: sharp is not installed. Run: npm install -D sharp");
    process.exit(1);
  }

  const svgBuffer = readFileSync(SVG_PATH);

  for (const size of SIZES) {
    const outPath = resolve(OUT_DIR, `${size}.png`);
    await sharp(svgBuffer, { density: 300 })
      .resize(size, size, {
        fit: "contain",
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .png()
      .toFile(outPath);
    console.log(`Generated ${outPath}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
