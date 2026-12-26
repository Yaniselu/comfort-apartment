import { readFileSync, writeFileSync } from "node:fs";
const dir = "dist/browser";
const html = readFileSync(dir + "/index.html", "utf8").replace(
  "<head>",
  '<head><meta name="comfort-error" content="404"><meta name="robots" content="noindex">',
);
writeFileSync(dir + "/404.html", html);
