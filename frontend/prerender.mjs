// Writes one ready-made HTML file per page after `ng build`, with that
// page's title, description, canonical address and language versions, so
// search engines and link previews (WhatsApp, Facebook) read them without
// running JavaScript. Angular replaces the short text inside <ca-root> as
// soon as the app starts. Also writes the branded 404 page.
import { readFileSync, writeFileSync } from "node:fs";
import { pages, keywords } from "./src/seo-pages.ts";

const dir = "dist/browser";
const origin = "https://comfort-apartment-craiova.vercel.app";
const languages = ["ro", "bg", "en", "es", "pt", "sr", "el"];
const template = readFileSync(dir + "/index.html", "utf8");
const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const nav = [
  ["/", "Acasă"],
  ["/apartament", "Apartament"],
  ["/check-in", "Check-in"],
  ["/locatii", "Locuri utile"],
  ["/info", "Informații utile"],
];
const data = {
  "@context": "https://schema.org",
  "@type": "LodgingBusiness",
  name: "Comfort Apartment",
  alternateName: "Comfort Apartment Craiova",
  description: pages["/"].text[0],
  url: origin + "/",
  image: origin + "/photos/og.jpg",
  address: { "@type": "PostalAddress", addressLocality: "Craiova", addressRegion: "Dolj", addressCountry: "RO" },
  checkinTime: "15:00",
  checkoutTime: "11:00",
};

function page(path) {
  const p = pages[path];
  const title = path === "/" ? p.title[0] : `${p.title[0]} · Comfort Apartment Craiova`;
  const text = p.text[0] || pages["/"].text[0];
  const url = origin + path;
  const alternates = languages
    .map((l) => `<link rel="alternate" hreflang="${l === "sr" ? "sr-Latn" : l}" href="${url}${l === "ro" ? "" : "?lang=" + l}" />`)
    .concat(`<link rel="alternate" hreflang="x-default" href="${url}" />`)
    .join("");
  let html = template
    .replace(/<title>[^<]*<\/title>/, `<title>${escape(title)}</title>`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*"/, `$1${escape(text)}"`)
    .replace(/(<meta\s+property="og:title"\s+content=")[^"]*"/, `$1${escape(title)}"`)
    .replace(/(<meta\s+property="og:description"\s+content=")[^"]*"/, `$1${escape(text)}"`)
    .replace(/(<link\s+rel="canonical"\s+href=")[^"]*"/, `$1${url}"`)
    .replace(/(<meta\s+property="og:url"\s+content=")[^"]*"/, `$1${url}"`);
  for (const check of [title, text, url]) if (!html.includes(escape(check))) throw new Error(`prerender: ${path} head not updated`);
  const head =
    `<meta name="keywords" content="${escape(keywords[0])}" />` +
    `<meta name="robots" content="${p.index ? "index, follow" : "noindex"}" />` +
    alternates +
    `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
  const heading = path === "/" ? "Comfort Apartment Craiova" : `${p.title[0]} · Comfort Apartment Craiova`;
  const body =
    `<div class="prerender"><h1>${escape(heading)}</h1><p>${escape(text)}</p><nav>` +
    nav.map(([href, label]) => `<a href="${href}">${label}</a>`).join("") +
    `</nav></div>`;
  html = html.replace("</head>", head + "</head>").replace("<ca-root></ca-root>", `<ca-root>${body}</ca-root>`);
  return html;
}

for (const path of Object.keys(pages)) writeFileSync(dir + (path === "/" ? "/index.html" : path + ".html"), page(path));
writeFileSync(
  dir + "/404.html",
  page("/")
    .replace('content="index, follow"', 'content="noindex"')
    .replace("<head>", '<head><meta name="comfort-error" content="404">'),
);
