import { defineConfig } from "wxt";
import tailwindcss from "@tailwindcss/vite";

// See https://wxt.dev/api/config.html
export default defineConfig({
  srcDir: "src",
  extensionApi: "chrome",
  manifest: {
    name: "Email Extractor",
    description: "Extract emails from any webpage in one click",
    version: "1.0.0",
    permissions: ["storage", "activeTab", "scripting", "alarms"],
    optional_host_permissions: ["https://*/*", "http://*/*"],
    action: {
      default_popup: "popup.html",
    },
    content_security_policy: {
      extension_pages: "script-src 'self'; object-src 'none'",
    },
    homepage_url: "https://melodic-entremet-810595.netlify.app/privacy-policy.html",
  },
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  webExt: {
    chromiumBinary: process.env.CHROME_PATH,
  },
});