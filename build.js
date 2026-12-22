import { cpSync, mkdirSync } from "node:fs";
mkdirSync("dist/logos", { recursive: true });
for (const file of [
  "index.html",
  "mark.svg",
  "app.js",
  "layout.js",
  "scene.js",
  "widgets.js",
  "style.css",
])
  cpSync("public/" + file, "dist/" + file);
cpSync("node_modules/lucide/dist/umd/lucide.min.js", "dist/icons.js");
cpSync(
  "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  "dist/inter.woff2",
);
for (const icon of [
  "google-color",
  "openai",
  "claude-color",
  "deepseek-color",
  "perplexity-color",
  "github",
  "notion",
  "gemini-color",
  "grok",
  "muse-color",
])
  cpSync(
    "node_modules/@lobehub/icons-static-svg/icons/" + icon + ".svg",
    "dist/logos/" + icon + ".svg",
  );
