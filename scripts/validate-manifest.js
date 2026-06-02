#!/usr/bin/env node
/**
 * Validate the generated Chrome extension manifest for MV3 compliance.
 * Reads `.output/chrome-mv3-dev/manifest.json`.
 * Exit code 0 on pass, 1 on fail with a specific error message.
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const MANIFEST_PATH = resolve(process.cwd(), ".output/chrome-mv3-dev/manifest.json");

const VALID_MV3_PERMISSIONS = new Set([
  "activeTab",
  "alarms",
  "background",
  "bookmarks",
  "browsingData",
  "clipboardRead",
  "clipboardWrite",
  "contentSettings",
  "contextMenus",
  "cookies",
  "debugger",
  "declarativeContent",
  "declarativeNetRequest",
  "declarativeNetRequestWithHostAccess",
  "declarativeNetRequestFeedback",
  "desktopCapture",
  "downloads",
  "favicon",
  "fontSettings",
  "geolocation",
  "history",
  "identity",
  "idle",
  "management",
  "nativeMessaging",
  "notifications",
  "offscreen",
  "pageCapture",
  "power",
  "printerProvider",
  "printing",
  "printingMetrics",
  "privacy",
  "processes",
  "proxy",
  "readingList",
  "runtime",
  "scripting",
  "search",
  "sessions",
  "sidePanel",
  "storage",
  "system.cpu",
  "system.display",
  "system.memory",
  "system.storage",
  "tabCapture",
  "tabGroups",
  "tabs",
  "topSites",
  "tts",
  "ttsEngine",
  "unlimitedStorage",
  "vpnProvider",
  "wallpaper",
  "webAuthenticationProxy",
  "webNavigation",
  "webRequest",
]);

function fail(message) {
  console.error(`MANIFEST VALIDATION FAILED: ${message}`);
  process.exit(1);
}

function main() {
  if (!existsSync(MANIFEST_PATH)) {
    fail(`Manifest not found at ${MANIFEST_PATH}. Run build first.`);
  }

  let manifest;
  try {
    manifest = JSON.parse(readFileSync(MANIFEST_PATH, "utf-8"));
  } catch {
    fail("Manifest is not valid JSON.");
  }

  if (manifest.manifest_version !== 3) {
    fail(`manifest_version must be 3, found: ${manifest.manifest_version}`);
  }

  if (
    manifest.web_accessible_resources &&
    Array.isArray(manifest.web_accessible_resources)
  ) {
    for (const entry of manifest.web_accessible_resources) {
      const resources = Array.isArray(entry.resources) ? entry.resources : [];
      for (const resource of resources) {
        if (
          typeof resource === "string" &&
          /^https?:\/\//.test(resource)
        ) {
          fail(
            `web_accessible_resources contains remote origin: ${resource}`
          );
        }
      }
    }
  }

  if (manifest.permissions && Array.isArray(manifest.permissions)) {
    for (const perm of manifest.permissions) {
      if (typeof perm !== "string") {
        fail(`Permission entry is not a string: ${String(perm)}`);
      }
      if (!VALID_MV3_PERMISSIONS.has(perm)) {
        fail(`Invalid or unknown MV3 permission: ${perm}`);
      }
    }
  }

  const csp =
    manifest.content_security_policy?.extension_pages ??
    manifest.content_security_policy ??
    "";

  if (typeof csp === "string") {
    if (csp.includes("'unsafe-inline'")) {
      fail("CSP contains 'unsafe-inline'");
    }
    if (csp.includes("'unsafe-eval'")) {
      fail("CSP contains 'unsafe-eval'");
    }
  } else if (typeof csp === "object" && csp !== null) {
    const cspString = JSON.stringify(csp);
    if (cspString.includes("'unsafe-inline'")) {
      fail("CSP contains 'unsafe-inline'");
    }
    if (cspString.includes("'unsafe-eval'")) {
      fail("CSP contains 'unsafe-eval'");
    }
  }

  console.log("Manifest validation passed.");
  process.exit(0);
}

main();
