import { Settings } from "./site";
import { languages } from "./shared";

// What search engines and link previews read: a title and description per
// page in the visitor's language, the canonical address, the other language
// versions, and structured data about the apartment.
export const pages: Record<string, { title: [string, string]; text: [string, string]; index: boolean }> = {
  "/": {
    title: ["Comfort Apartment · Craiova", "Comfort Apartment · Craiova"],
    text: [
      "Apartament întreg de 50 m² în Craiova, cu dormitor separat, bucătărie, balcon închis, Wi-Fi și parcare privată gratuită. Rezervă pe Booking.com.",
      "An entire 50 m² apartment in Craiova with a separate bedroom, kitchen, enclosed balcony, Wi-Fi and free private parking. Book on Booking.com.",
    ],
    index: true,
  },
  "/apartament": {
    title: ["Apartament", "Apartment"],
    text: [
      "Fotografii, facilități și reguli pentru Comfort Apartment din Craiova: living, dormitor, bucătărie, baie și balcon.",
      "Photos, amenities and house rules for Comfort Apartment in Craiova: living room, bedroom, kitchen, bathroom and balcony.",
    ],
    index: true,
  },
  "/check-in": {
    title: ["Check-in", "Check-in"],
    text: [
      "Ghidul de check-in pentru oaspeții Comfort Apartment: introdu codul primit de la gazdă pentru acces, parcare și Wi-Fi.",
      "The check-in guide for Comfort Apartment guests: enter the code from your host for entry, parking and Wi-Fi.",
    ],
    index: true,
  },
  "/locatii": {
    title: ["Locuri utile", "Places"],
    text: [
      "Restaurante, cumpărături, obiective turistice și transport lângă Comfort Apartment din Craiova, cu distanțe și costuri estimate.",
      "Restaurants, shopping, sights and transport near Comfort Apartment in Craiova, with distances and estimated costs.",
    ],
    index: true,
  },
  "/info": {
    title: ["Informații utile", "Good to know"],
    text: [
      "Informații utile pentru sejurul în Craiova: urgențe, farmacii, transport, evenimente și vremea.",
      "Useful information for your stay in Craiova: emergencies, pharmacies, transport, events and weather.",
    ],
    index: true,
  },
  "/termeni": {
    title: ["Termeni și condiții", "Terms and conditions"],
    text: [
      "Termenii de utilizare ai site-ului Comfort Apartment din Craiova.",
      "Terms of use for the Comfort Apartment Craiova website.",
    ],
    index: true,
  },
  "/confidentialitate": {
    title: ["Politica de confidențialitate", "Privacy policy"],
    text: [
      "Cum folosește site-ul Comfort Apartment datele vizitatorilor.",
      "How the Comfort Apartment website uses visitors' data.",
    ],
    index: true,
  },
  "/admin": { title: ["Administrare", "Admin"], text: ["", ""], index: false },
};
const ogLocale: Record<string, string> = { ro: "ro_RO", en: "en_GB", bg: "bg_BG", es: "es_ES", pt: "pt_PT", sr: "sr_RS", el: "el_GR" };

function tag(selector: string, create: () => HTMLElement) {
  return (document.head.querySelector(selector) as HTMLElement | null) ?? document.head.appendChild(create());
}
function meta(attr: "name" | "property", key: string, value: string) {
  const el = tag(`meta[${attr}="${key}"]`, () => {
    const m = document.createElement("meta");
    m.setAttribute(attr, key);
    return m;
  });
  el.setAttribute("content", value);
}
function link(rel: string, href: string, lang?: string) {
  const selector = lang ? `link[rel="${rel}"][hreflang="${lang}"]` : `link[rel="${rel}"]:not([hreflang])`;
  const el = tag(selector, () => {
    const l = document.createElement("link");
    l.rel = rel;
    if (lang) l.hreflang = lang;
    return l;
  });
  el.setAttribute("href", href);
}

export function updateHead(
  path: string,
  lang: string,
  t: (ro: string, en: string) => string,
  say: (v: Settings["about"]) => string,
  settings: Settings,
) {
  const page = pages[path];
  const origin = location.origin;
  const title = !page ? "404 · Comfort Apartment" : path === "/" ? t(...page.title) : `${t(...page.title)} · Comfort Apartment Craiova`;
  const text = page?.text[0] ? t(...page.text) : "";
  const url = (code: string) => origin + path + (code === "ro" ? "" : `?lang=${code}`);
  document.title = title;
  if (text) {
    meta("name", "description", text);
    meta("property", "og:description", text);
  }
  meta("property", "og:title", title);
  meta("property", "og:url", url(lang));
  meta("property", "og:locale", ogLocale[lang] ?? "ro_RO");
  meta("name", "robots", page?.index ? "index, follow" : "noindex");
  link("canonical", url(lang));
  for (const l of languages) link("alternate", url(l.code), l.code === "sr" ? "sr-Latn" : l.code);
  link("alternate", url("ro"), "x-default");

  // Structured data (schema.org) about the apartment, from the host's settings.
  const data = {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    name: "Comfort Apartment",
    description: say(settings.about),
    url: origin + "/",
    image: origin + "/photos/og.jpg",
    address: { "@type": "PostalAddress", addressLocality: "Craiova", addressRegion: "Dolj", addressCountry: "RO" },
    checkinTime: settings.times.checkin,
    checkoutTime: settings.times.checkout,
    amenityFeature: settings.facilities.map((f) => ({ "@type": "LocationFeatureSpecification", name: say(f.text), value: true })),
    sameAs: [`https://www.booking.com/hotel/${settings.booking}.html`],
    inLanguage: languages.map((l) => l.code),
  };
  const script = tag('script[type="application/ld+json"]', () => {
    const s = document.createElement("script");
    s.type = "application/ld+json";
    return s;
  });
  // A data block: browsers never run it, and textContent keeps it as text.
  script.textContent = JSON.stringify(data);
}
