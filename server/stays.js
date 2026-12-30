import {
  createCipheriv,
  createDecipheriv,
  createHash,
  timingSafeEqual,
  randomBytes,
  randomUUID,
  scryptSync,
} from "node:crypto";
import { Temporal } from "@js-temporal/polyfill";
import { siteSettings, publicSite, uploadKey, Invalid, point } from "./site.js";
import { withNewReviews, offered } from "./reviews.js";

export class AccessError extends Error {
  constructor(status, reason) {
    super("Request refused");
    this.status = status;
    this.reason = reason;
  }
}
function check(condition, status = 400, reason) {
  if (!condition) throw new AccessError(status, reason);
}
// Reads the site file, changes it and writes it back only if nobody else
// wrote it meanwhile. On a clash (two tabs, two quick saves) it starts again
// from the newer file, a few times, before giving up.
async function changeSite(site, update) {
  for (let attempt = 0; ; attempt++) {
    const stored = await site.read();
    const [value, result] = update(stored.value);
    try {
      await site.write(value, stored.etag);
      return result;
    } catch (e) {
      if (!(e instanceof AccessError && e.status === 409) || attempt >= 3) {
        if (e instanceof AccessError && e.status === 409) throw new AccessError(409, "busy");
        throw e;
      }
      await new Promise((r) => setTimeout(r, 150 * (attempt + 1)));
    }
  }
}
function digest(text) {
  return createHash("sha256").update(text).digest("hex");
}
function matches(hex, input) {
  return timingSafeEqual(Buffer.from(hex), Buffer.from(digest(input)));
}
function encrypt(state, key) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([
    c.update(JSON.stringify(state)),
    c.final(),
  ]);
  return Buffer.concat([iv, c.getAuthTag(), ciphertext]);
}
function decrypt(bytes, key) {
  const c = createDecipheriv("aes-256-gcm", key, bytes.subarray(0, 12));
  c.setAuthTag(bytes.subarray(12, 28));
  return JSON.parse(
    Buffer.concat([c.update(bytes.subarray(28)), c.final()]).toString(),
  );
}
function localTime(value) {
  check(
    typeof value === "string" &&
      /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?$/.test(value),
  );
  try {
    return Temporal.PlainDateTime.from(value).toZonedDateTime(
      "Europe/Bucharest",
      { disambiguation: "reject" },
    ).epochMilliseconds;
  } catch {
    throw new AccessError(400);
  }
}
// A code opens at the start of the arrival day (Romania time), so a guest
// can use it as soon as the host sends it, even before the 15:00 check-in.
export function opens(start) {
  return Temporal.Instant.fromEpochMilliseconds(Date.parse(start))
    .toZonedDateTimeISO("Europe/Bucharest")
    .startOfDay().epochMilliseconds;
}
const limits = {
  address: 200,
  apartment: 200,
  door: 100,
  entry: 1500,
  parking: 1000,
  ssid: 150,
  wifi: 150,
  quiet: 200,
  heat: 1500,
  checkout: 1000,
  contact: 200,
  notes: 1500,
};
const locales = ["ro", "en", "bg", "es", "pt", "sr", "el"];
// A fixed field is one text or one text per site language.
function localized(value, max) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const out = {};
    for (const code of locales)
      if (typeof value[code] === "string" && value[code].trim())
        out[code] = value[code].trim();
    check(
      (out.ro || out.en) && Object.values(out).every((v) => v.length <= max),
    );
    return out;
  }
  return String(value ?? "").trim();
}
// Text saved from the admin page: one text per site language for each field.
export function edited(body) {
  check(body && typeof body === "object" && !Array.isArray(body));
  check(Object.keys(body).every((k) => k in limits));
  const out = {};
  for (const [name, max] of Object.entries(limits)) {
    const value = body[name];
    if (typeof value === "string") {
      check(value.length <= max);
      out[name] = value.trim();
    } else if (value && typeof value === "object" && !Array.isArray(value)) {
      const text = {};
      for (const code of locales) {
        const v = value[code];
        check(v === undefined || v === null || typeof v === "string");
        if (typeof v === "string" && v.trim()) {
          check(v.length <= max);
          text[code] = v.trim();
        }
      }
      out[name] = text;
    } else check(value === undefined || value === null);
    const v = out[name];
    const filled = typeof v === "string" ? !!v : !!(v && (v.ro || v.en));
    if (!filled) out[name] = "";
    check(name === "notes" || filled);
  }
  return out;
}
// Admin password chosen on the admin page, kept only as a salted scrypt hash.
function hashPassword(text, salt = randomBytes(16).toString("hex")) {
  return { salt, hash: scryptSync(text, salt, 32, { N: 16384, r: 8, p: 1 }).toString("hex") };
}
function samePassword(stored, text) {
  const { hash } = hashPassword(text, stored.salt);
  return timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(stored.hash, "hex"));
}
export function guide(body, partial = false) {
  if (partial) {
    const out = Object.fromEntries(
      Object.entries(limits).map(([k, max]) => [k, localized(body[k], max)]),
    );
    check(out.address);
    return out;
  }
  check(Object.keys(body).length === Object.keys(limits).length);
  for (const [name, max] of Object.entries(limits)) {
    const value = body[name];
    check(
      typeof value === "string" &&
        value.length <= max &&
        (name === "notes" || value.trim().length),
    );
  }
  return body;
}

// The same encrypted snapshot carries the grants and the current admin session.
// Compare-and-swap prevents a concurrent save from silently restoring a revoked code.
export async function execute({
  route,
  body,
  bearer,
  store,
  key,
  password,
  fixedGuide = null,
  site = null,
  now = Date.now(),
}) {
  // Distinct reasons let the admin page explain a deployment mistake.
  if (key.length !== 32) throw new AccessError(503, "app-key");
  if (
    typeof password !== "string" ||
    password.length < 7 ||
    password.length > 128
  )
    throw new AccessError(503, "admin-password");
  check(body && typeof body === "object" && !Array.isArray(body));
  if (route === "login") {
    check(
      typeof body.password === "string" &&
        body.password.length <= 128 &&
        typeof body.username === "string" &&
        body.username.length <= 64,
      401,
    );
  } else if (route === "unlock") {
    check(typeof body.code === "string" && body.code.length <= 32);
  } else
    check(
      typeof bearer === "string" &&
        bearer.startsWith("Bearer ") &&
        bearer.length < 128,
      401,
    );

  let snap;
  try {
    snap = await store.read();
  } catch (e) {
    if (e instanceof AccessError) throw e;
    console.error("guide storage read", e?.name, e?.message);
    throw new AccessError(503, "storage");
  }
  let data;
  try {
    data = snap
      ? decrypt(snap.bytes, key)
      : { grants: {}, guide: null, session: null };
  } catch {
    // The stored snapshot was written with a different APP_KEY.
    throw new AccessError(503, "app-key-mismatch");
  }
  // Details edited on the admin page win; GUIDE_JSON is the starting point
  // and comes back when the host resets them.
  const current = () => data.guide || fixedGuide;
  // A password set on the admin page applies until ADMIN_PASSWORD is changed
  // in Vercel, which is how a forgotten password is recovered.
  const account =
    data.admin && data.admin.env === digest(password) ? data.admin : null;
  const save = async () => {
    try {
      await store.write(encrypt(data, key), snap?.etag);
    } catch (e) {
      if (e instanceof AccessError) throw e;
      console.error("guide storage write", e?.name, e?.message);
      throw new AccessError(503, "storage");
    }
  };
  let dirty = false;
  for (const [hash, stay] of Object.entries(data.grants)) {
    if (Date.parse(stay.end) <= now) {
      delete data.grants[hash];
      dirty = true;
    }
  }
  if (route === "login") {
    const user = body.username.trim().toLowerCase();
    const ok = account
      ? user === account.user && samePassword(account, body.password)
      : user === "admin" && matches(digest(password), body.password.trim());
    check(ok, 401);
    const token = randomBytes(32).toString("base64url");
    data.session = { hash: digest("Bearer " + token), expires: now + 900000 };
    await save();
    return { token };
  }
  if (route === "unlock") {
    const code = body.code.toUpperCase().replace(/[- ]/g, "");
    const stay = data.grants[digest(code)];
    check(
      stay &&
        !stay.blocked &&
        opens(stay.start) <= now &&
        now < Date.parse(stay.end) &&
        current(),
      401,
    );
    return {
      guide: current(),
      expires: stay.end,
      remainingSeconds: Math.floor((Date.parse(stay.end) - now) / 1000),
    };
  }
  check(
    data.session &&
      data.session.expires > now &&
      matches(data.session.hash, bearer),
    401,
  );
  switch (route) {
    case "admin/dashboard":
      break;
    case "admin/logout":
      data.session = null;
      await save();
      return null;
    case "admin/guide":
      data.guide = edited(body);
      dirty = true;
      break;
    case "admin/guide-reset":
      check(fixedGuide, 409);
      data.guide = null;
      dirty = true;
      break;
    case "admin/account": {
      check(
        typeof body.current === "string" &&
          body.current.length <= 128 &&
          typeof body.next === "string" &&
          typeof body.username === "string",
      );
      const ok = account
        ? samePassword(account, body.current)
        : matches(digest(password), body.current.trim());
      check(ok, 403);
      const user = body.username.trim().toLowerCase();
      check(/^[a-z0-9._-]{3,32}$/.test(user));
      check(body.next.length >= 10 && body.next.length <= 128 && body.next.trim() === body.next);
      data.admin = { user, ...hashPassword(body.next), env: digest(password) };
      // Every open admin session ends; the host signs in again.
      data.session = null;
      await save();
      return null;
    }
    case "admin/site": {
      check(site);
      return changeSite(site, (value) => {
        let settings;
        try {
          settings = siteSettings(body, value.uploads || [], data.home || null);
        } catch (e) {
          if (e instanceof Invalid) throw new AccessError(400);
          throw e;
        }
        const { uploads, ...rest } = settings;
        return [{ ...value, settings: rest, uploads, offered: offered(value) }, { site: publicSite(rest), uploads }];
      });
    }
    case "admin/upload": {
      check(site);
      check(typeof body.photo === "string" && typeof body.thumb === "string");
      const photo = picture(body.photo, 3_000_000);
      const thumb = picture(body.thumb, 400_000);
      check(((await site.read()).value.uploads || []).length < 80, 409, "photo-limit");
      const name = "u-" + randomUUID();
      await site.putPhoto(name, photo, thumb);
      try {
        return await changeSite(site, (value) => {
          const uploads = [...(value.uploads || [])];
          check(uploads.length < 80, 409, "photo-limit");
          uploads.push({ key: name, added: new Date(now).toISOString() });
          return [{ ...value, uploads }, { key: name, uploads }];
        });
      } catch (e) {
        // A photo that is not listed would never be shown or removed.
        await site.delPhoto(name).catch(() => {});
        throw e;
      }
    }
    case "admin/photo-remove": {
      check(site && typeof body.key === "string" && uploadKey.test(body.key));
      const result = await changeSite(site, (value) => {
        // A photo still shown somewhere on the site cannot be removed.
        check(!value.settings || !JSON.stringify(publicSite(value.settings)).includes(body.key), 409, "photo-used");
        const uploads = (value.uploads || []).filter((u) => u.key !== body.key);
        return [{ ...value, uploads }, { uploads }];
      });
      await site.delPhoto(body.key);
      return result;
    }
    case "admin/export": {
      // Everything needed to rebuild the site and the guest codes. Photo files
      // stay in Blob storage; the backup lists their names.
      const stored = site ? await site.read() : null;
      return {
        format: "comfort-apartment-backup",
        version: 1,
        created: new Date(now).toISOString(),
        guide: data.guide || fixedGuide || null,
        stays: Object.values(data.grants),
        site: stored?.value.settings || null,
        uploads: stored?.value.uploads || [],
        home: data.home || null,
      };
    }
    case "admin/home": {
      // The apartment's pin, kept only in the encrypted snapshot. Places get
      // their distance from it; the pin itself is never shown to visitors.
      let home = null;
      if (body.point !== null) {
        try {
          home = point(body.point);
        } catch {
          throw new AccessError(400);
        }
      }
      data.home = home;
      await save();
      // Work the distances out again for the places already saved.
      if (home && site) {
        await changeSite(site, (value) => {
          if (!value.settings?.places) return [value, null];
          const { uploads, ...rest } = siteSettings(value.settings, value.uploads || [], home);
          return [{ ...value, settings: rest, uploads }, null];
        });
      }
      break;
    }
    case "admin/resolve":
      return { url: await openShortLink(body.url) };
    case "admin/import": {
      const b = body.backup;
      check(b && typeof b === "object" && b.format === "comfort-apartment-backup" && b.version === 1);
      const guide = b.guide ? edited(b.guide) : null;
      let home;
      if (b.home !== undefined && b.home !== null) {
        try {
          home = point(b.home);
        } catch {
          throw new AccessError(400, "backup-site");
        }
      }
      check(Array.isArray(b.stays) && b.stays.length <= 500);
      const grants = {};
      for (const stay of b.stays) {
        check(stay && typeof stay === "object");
        const code = typeof stay.code === "string" ? stay.code : "";
        check(/^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/.test(code));
        const start = Date.parse(stay.start), end = Date.parse(stay.end);
        check(Number.isFinite(start) && Number.isFinite(end) && start < end);
        check(typeof stay.label === "string" && stay.label.length <= 80 && typeof stay.blocked === "boolean");
        if (end <= now) continue;
        grants[digest(code.replace(/-/g, ""))] = {
          id: randomUUID(),
          start: new Date(start).toISOString(),
          end: new Date(end).toISOString(),
          label: stay.label.trim(),
          blocked: stay.blocked,
          code,
        };
      }
      let settings = null;
      if (b.site) {
        check(site);
        const stored = await site.read();
        try {
          settings = siteSettings(b.site, stored.value.uploads || [], home ?? data.home ?? null);
        } catch (e) {
          if (e instanceof Invalid) throw new AccessError(400, "backup-site");
          throw e;
        }
      }
      data.grants = grants;
      if (guide) data.guide = guide;
      if (home) data.home = home;
      await save();
      if (settings) {
        const { uploads, ...rest } = settings;
        await changeSite(site, (value) => [{ ...value, settings: rest, uploads, offered: offered(value) }, null]);
      }
      break;
    }
    case "admin/issue": {
      check(current() && Object.keys(data.grants).length < 500, 409);
      const from = localTime(body.start),
        to = localTime(body.end);
      check(from < to && to > now && to <= now + 1095 * 86400000);
      const label = body.label ?? "";
      check(typeof label === "string" && label.length <= 80);
      const code = Array.from(
        randomBytes(12),
        (n) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n & 31],
      ).join("");
      const stay = {
        id: randomUUID(),
        start: new Date(from).toISOString(),
        end: new Date(to).toISOString(),
        label: label.trim(),
        blocked: false,
      };
      // Kept only inside the encrypted snapshot so the host can copy it again.
      stay.code = code.match(/.{4}/g).join("-");
      data.grants[digest(code)] = stay;
      await save();
      return { stay, code: stay.code };
    }
    case "admin/revoke": {
      check(typeof body.id === "string" && body.id.length === 36);
      for (const [hash, stay] of Object.entries(data.grants)) {
        if (stay.id === body.id) {
          delete data.grants[hash];
          dirty = true;
        }
      }
      break;
    }
    case "admin/block": {
      check(
        typeof body.id === "string" &&
          body.id.length === 36 &&
          typeof body.blocked === "boolean",
      );
      const stay = Object.values(data.grants).find((s) => s.id === body.id);
      check(stay, 404);
      stay.blocked = body.blocked;
      dirty = true;
      break;
    }
    default:
      throw new AccessError(404);
  }
  if (dirty) await save();
  const stored = site ? await site.read() : null;
  return {
    guide: current(),
    fixed: !!fixedGuide,
    custom: !!data.guide,
    user: account ? account.user : "admin",
    home: data.home || null,
    site: publicSite(withNewReviews(stored?.value)),
    uploads: stored?.value.uploads || [],
    stays: Object.values(data.grants).sort((a, b) =>
      a.start.localeCompare(b.start),
    ),
  };
}

// An uploaded picture, already resized in the admin's browser. Only WebP and
// JPEG are accepted, recognised by their first bytes, not by what the client says.
function picture(base64, max) {
  check(base64.length <= Math.ceil((max * 4) / 3) + 4 && /^[A-Za-z0-9+/]+=*$/.test(base64), 413);
  const bytes = Buffer.from(base64, "base64");
  check(bytes.length > 64 && bytes.length <= max);
  if (bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP")
    return { bytes, type: "image/webp" };
  check(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff);
  return { bytes, type: "image/jpeg" };
}

// Short map links (maps.app.goo.gl/…) only say where they lead after a
// redirect. Follows at most a few redirects, only between Google's map hosts,
// and returns the final address; it never reads the pages themselves.
const mapHosts = new Set([
  "maps.app.goo.gl", "goo.gl", "g.co", "maps.google.com", "www.google.com", "google.com",
  "www.google.ro", "google.ro", "consent.google.com",
]);
export async function openShortLink(value) {
  check(typeof value === "string" && value.length <= 300);
  let url;
  try {
    url = new URL(value.trim());
  } catch {
    throw new AccessError(400);
  }
  for (let hop = 0; hop < 5; hop++) {
    check(url.protocol === "https:" && mapHosts.has(url.hostname), 400);
    if (url.hostname === "consent.google.com" && url.searchParams.get("continue")) {
      url = new URL(url.searchParams.get("continue"));
      continue;
    }
    if (!["maps.app.goo.gl", "goo.gl", "g.co"].includes(url.hostname)) return url.href;
    let r;
    try {
      r = await fetch(url.href, { method: "GET", redirect: "manual", signal: AbortSignal.timeout(6000) });
    } catch {
      throw new AccessError(502);
    }
    const next = r.headers.get("location");
    await r.body?.cancel().catch(() => {});
    check(next && r.status >= 300 && r.status < 400, 404);
    url = new URL(next, url);
  }
  throw new AccessError(404);
}
