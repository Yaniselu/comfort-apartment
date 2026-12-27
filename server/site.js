// Public site settings edited from the admin page: check-in times, guest
// reviews and the overall score, and which photo appears where. Everything is
// validated field by field and rebuilt, so nothing unexpected is ever stored
// or served back to visitors.
import { randomUUID } from "node:crypto";

export const locales = ["ro", "en", "bg", "es", "pt", "sr", "el"];
export const rooms = ["living", "kitchen", "bedroom", "bathroom", "balcony", "hall", "building"];
export const categories = ["cleanliness", "comfort", "facilities", "value", "location", "staff", "wifi"];
// Photos shipped with the site (public/photos/w/<id>.webp).
export const builtin = new Set([
  "21", "22", "23", "24", "25", "26", "28", "29", "30", "31", "32", "33",
  "34", "35", "36", "37", "38", "39", "40", "41", "42", "44",
]);
// Icons the admin may choose for rules and facilities (all exist in the site).
export const icons = new Set([
  "ban", "cigarette", "pet", "moon", "clock", "door", "key", "parking", "wifi", "bed", "tv",
  "fridge", "coffee", "bath", "sofa", "size", "heat", "shirt", "car", "check", "info", "phone",
  "pin", "lock", "star", "calendar", "food", "shopping", "images", "house", "language", "bus",
  "train", "plane", "sun", "map", "bell", "museum", "park", "hospital", "pill",
]);
// Pictures shipped for places (public/images/<name>.webp).
export const placeImages = new Set([
  "centre", "park", "museum", "square", "street", "btg", "malla", "mallb", "craft", "grill",
  "soup", "medical", "clinic", "meds", "pharmacy", "rail", "air",
]);
export const uploadKey = /^u-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export class Invalid extends Error {}
function ok(condition) {
  if (!condition) throw new Invalid("invalid site settings");
}
const isObject = (v) => v && typeof v === "object" && !Array.isArray(v);
function text(v, max, required = false) {
  ok(v === undefined || v === null || typeof v === "string");
  const s = (v ?? "").trim();
  ok(s.length <= max && (!required || s.length > 0));
  return s;
}
// One text per site language; empty languages are dropped.
function translated(v, max) {
  if (v === undefined || v === null) return undefined;
  ok(isObject(v));
  const out = {};
  for (const code of locales) {
    const s = text(v[code], max);
    if (s) out[code] = s;
  }
  return Object.keys(out).length ? out : undefined;
}
// A visible text: Romanian or English is required, other languages optional.
function words(v, max) {
  const out = translated(v, max);
  ok(out && (out.ro || out.en));
  return out;
}
function iconText(v, max) {
  ok(isObject(v) && icons.has(v.icon));
  return { icon: v.icon, text: words(v.text, max) };
}
function score(v) {
  ok(typeof v === "number" && Number.isFinite(v) && v >= 1 && v <= 10);
  return Math.round(v * 10) / 10;
}
function time(v) {
  ok(typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v));
  return v;
}
function photo(v, uploads) {
  ok(typeof v === "string" && (builtin.has(v) || (uploadKey.test(v) && uploads.has(v))));
  return v;
}
// "lat,lon" anywhere in Romania and around it.
export function point(v) {
  ok(typeof v === "string" && /^-?\d{1,2}\.\d{1,7},-?\d{1,3}\.\d{1,7}$/.test(v));
  const [lat, lon] = v.split(",").map(Number);
  ok(lat >= 43 && lat <= 49 && lon >= 19 && lon <= 31);
  return `${lat.toFixed(5)},${lon.toFixed(5)}`;
}
// Road distance from the apartment, estimated from the straight line: city
// streets are about 30% longer. Whole kilometres, so the apartment's own
// position cannot be worked out from the distances shown.
export function roadKm(from, to) {
  const [a, b] = [from, to].map((p) => p.split(",").map(Number));
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b[0] - a[0]) * rad) / 2) ** 2 +
    Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(((b[1] - a[1]) * rad) / 2) ** 2;
  return Math.max(1, Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * 1.3));
}
function place(p, uploads, home) {
  ok(isObject(p));
  ok(Number.isInteger(p.cat) && p.cat >= 1 && p.cat <= 5 && icons.has(p.icon));
  ok(typeof p.photo === "string" && (placeImages.has(p.photo) || builtin.has(p.photo) || (uploadKey.test(p.photo) && uploads.has(p.photo))));
  const out = {
    name: words(p.name, 80),
    note: translated(p.note, 200) ?? {},
    cat: p.cat,
    icon: p.icon,
    photo: p.photo,
    query: text(p.query, 200, true),
  };
  if (p.point !== undefined && p.point !== null && p.point !== "") out.point = point(p.point);
  // With the apartment's pin saved, the distance is always worked out here.
  if (home && out.point) out.km = roadKm(home, out.point);
  else if (p.km === null || p.km === undefined) out.km = null;
  else {
    ok(typeof p.km === "number" && Number.isFinite(p.km) && p.km >= 0.5 && p.km <= 500);
    out.km = Math.round(p.km);
  }
  if (p.illustrative === true) out.illustrative = true;
  return out;
}
function list(v, max) {
  ok(Array.isArray(v) && v.length <= max);
  return v;
}

function review(r) {
  ok(isObject(r));
  const original = r.original;
  ok(locales.includes(original));
  const out = {
    id: typeof r.id === "string" && /^[0-9a-f-]{36}$/.test(r.id) ? r.id : randomUUID(),
    name: text(r.name, 40, true),
    country: text(r.country, 2, true).toUpperCase(),
    original,
    reviewed: text(r.reviewed, 10, true),
    stay: text(r.stay, 7, true),
    nights: r.nights,
    score: score(r.score),
  };
  ok(/^[A-Z]{2}$/.test(out.country));
  ok(/^\d{4}-\d\d-\d\d$/.test(out.reviewed) && !Number.isNaN(Date.parse(out.reviewed)));
  ok(/^\d{4}-(0[1-9]|1[0-2])$/.test(out.stay));
  ok(Number.isInteger(out.nights) && out.nights >= 1 && out.nights <= 90);
  for (const [k, max] of [["title", 150], ["good", 1500], ["bad", 1500]]) {
    const value = translated(r[k], max);
    if (value) out[k] = value;
  }
  // The guest's own words must be there in at least one field.
  ok([out.title, out.good, out.bad].some((t) => t?.[original]));
  return out;
}

export function siteSettings(body, uploadsList = [], home = null) {
  ok(isObject(body));
  const uploads = new Set(uploadsList.map((u) => u.key));
  const t = body.times;
  ok(isObject(t));
  const r = body.rating ?? {};
  ok(isObject(r));
  const seen = new Set();
  const out = {
    times: { checkin: time(t.checkin), checkout: time(t.checkout) },
    rating: {
      score: r.score === null || r.score === undefined ? null : score(r.score),
      count:
        r.count === null || r.count === undefined
          ? null
          : (ok(Number.isInteger(r.count) && r.count >= 0 && r.count <= 100000), r.count),
      categories: list(r.categories ?? [], categories.length).map((c) => {
        ok(isObject(c) && categories.includes(c.key) && !seen.has(c.key));
        seen.add(c.key);
        return { key: c.key, score: score(c.score) };
      }),
    },
    reviews: list(body.reviews ?? [], 60).map(review),
    hero: list(body.hero, 12).map((h) => {
      ok(isObject(h) && rooms.includes(h.room));
      const focus = text(h.focus, 9) || "50% 50%";
      ok(/^\d{1,3}% \d{1,3}%$/.test(focus));
      return { room: h.room, photo: photo(h.photo, uploads), focus };
    }),
    gallery: list(body.gallery, 100).map((g) => {
      ok(isObject(g) && rooms.includes(g.room));
      return { photo: photo(g.photo, uploads), room: g.room, ro: text(g.ro, 120), en: text(g.en, 120) };
    }),
    // Older saved settings may lack these; the site then keeps its defaults.
    ...(body.about === undefined ? {} : { about: words(body.about, 1500) }),
    ...(body.rules === undefined ? {} : { rules: list(body.rules, 15).map((r) => iconText(r, 200)) }),
    ...(body.facilities === undefined ? {} : { facilities: list(body.facilities, 40).map((f) => iconText(f, 160)) }),
    ...(body.checklist === undefined ? {} : { checklist: list(body.checklist, 20).map((c) => words(c, 200)) }),
    ...(body.booking === undefined ? {} : { booking: bookingPath(body.booking) }),
    ...(body.places === undefined ? {} : { places: list(body.places, 60).map((p) => place(p, uploads, home)) }),
    checkinPhoto: photo(body.checkinPhoto, uploads),
    missingPhoto: photo(body.missingPhoto, uploads),
    uploads: uploadsList,
  };
  ok(out.hero.length >= 1);
  ok(new Set(out.reviews.map((x) => x.id)).size === out.reviews.length);
  return out;
}

// The hotel part of a Booking.com address, e.g. "ro/comfort-apartment-craiova1".
function bookingPath(v) {
  ok(typeof v === "string" && /^[a-z]{2}\/[a-z0-9][a-z0-9-]{2,99}$/.test(v));
  return v;
}
// What visitors may see: never anything from the private guide.
export function publicSite(site) {
  if (!site) return null;
  const { uploads, ...visible } = site;
  return visible;
}
