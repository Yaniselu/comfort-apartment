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

export function siteSettings(body, uploadsList = []) {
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
    checkinPhoto: photo(body.checkinPhoto, uploads),
    missingPhoto: photo(body.missingPhoto, uploads),
    uploads: uploadsList,
  };
  ok(out.hero.length >= 1);
  ok(new Set(out.reviews.map((x) => x.id)).size === out.reviews.length);
  return out;
}

// What visitors may see: never anything from the private guide.
export function publicSite(site) {
  if (!site) return null;
  const { times, rating, reviews, hero, gallery, checkinPhoto, missingPhoto } = site;
  return { times, rating, reviews, hero, gallery, checkinPhoto, missingPhoto };
}
