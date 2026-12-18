import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const dir = "dist/browser";
const html = readFileSync(dir + "/index.html", "utf8").replace(
  "<head>",
  '<head><meta name="comfort-error" content="404"><meta name="robots" content="noindex">',
);
mkdirSync(dir + "/error", { recursive: true });
for (const file of ["/404.html", "/error/404.html"])
  writeFileSync(dir + file, html);
