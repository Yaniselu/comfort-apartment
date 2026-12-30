import { get, head, put, del, BlobPreconditionFailedError, BlobNotFoundError } from "@vercel/blob";
import { AccessError, execute, guide } from "../server/stays.js";
import { publicSite, uploadKey } from "../server/site.js";
import { withNewReviews } from "../server/reviews.js";

const filename = "comfort/guide-v1.enc";
// The ETag of a download can be changed by compression on the way (JSON is
// served compressed), and then it never matches on a conditional write. The
// metadata API gives the stored ETag. It is read first: if the file changes
// in between, the write is refused and retried, never lost.
async function storedEtag(pathname) {
  try {
    return (await head(pathname)).etag;
  } catch (e) {
    if (e instanceof BlobNotFoundError) return null;
    throw e;
  }
}
const store = {
  async read() {
    const etag = await storedEtag(filename);
    if (!etag) return null;
    const res = await get(filename, { access: "private", useCache: false });
    if (!res) return null;
    if (res.statusCode !== 200) throw new AccessError(503);
    return {
      bytes: Buffer.from(await new Response(res.stream).arrayBuffer()),
      etag,
    };
  },
  async write(bytes, etag) {
    try {
      await put(filename, bytes, {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: !!etag,
        ...(etag ? { ifMatch: etag } : {}),
        contentType: "application/octet-stream",
      });
    } catch (e) {
      if (e instanceof BlobPreconditionFailedError) throw new AccessError(409);
      throw e;
    }
  },
};
// Public site settings (times, reviews, photos) live in their own file, so
// visitors can read them without touching the encrypted guest data.
const siteFile = "comfort/site-v1.json";
const photoPath = (key, thumb) => `comfort/photos/${key}${thumb ? "-t" : ""}`;
const siteStore = {
  async read() {
    const empty = { value: { settings: null, uploads: [] }, etag: undefined };
    const etag = await storedEtag(siteFile);
    if (!etag) return empty;
    const res = await get(siteFile, { access: "private", useCache: false });
    if (!res) return empty;
    if (res.statusCode !== 200) throw new AccessError(503);
    const value = JSON.parse(await new Response(res.stream).text());
    return { value, etag };
  },
  async write(value, etag) {
    try {
      await put(siteFile, JSON.stringify(value), {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: !!etag,
        ...(etag ? { ifMatch: etag } : {}),
        contentType: "application/json",
      });
    } catch (e) {
      if (e instanceof BlobPreconditionFailedError) throw new AccessError(409);
      throw e;
    }
  },
  async putPhoto(key, photo, thumb) {
    const options = { access: "private", addRandomSuffix: false };
    await put(photoPath(key, false), photo.bytes, { ...options, contentType: photo.type });
    await put(photoPath(key, true), thumb.bytes, { ...options, contentType: thumb.type });
  },
  async delPhoto(key) {
    await del([photoPath(key, false), photoPath(key, true)]);
  },
};
let cachedSite = { at: 0, body: null };
async function publicSettings() {
  // Each warm instance keeps a copy for a few seconds.
  if (Date.now() - cachedSite.at < 5000) return cachedSite.body;
  const { value } = await siteStore.read();
  const body = { site: publicSite(withNewReviews(value)) };
  cachedSite = { at: Date.now(), body };
  return body;
}
// Keep the counters bounded within each warm function instance.
let minute = 0;
const counts = new Map();
function limit(route, ip) {
  const bucket = Math.floor(Date.now() / 60000);
  if (minute !== bucket) {
    counts.clear();
    minute = bucket;
  }
  const max = route === "login" ? 5 : route === "unlock" ? 20 : 60;
  for (const key of [route, route + "/" + ip]) {
    const count = counts.get(key) || 0;
    if (count >= (key === route ? 20 * max : max)) throw new AccessError(429);
    counts.set(key, count + 1);
  }
}
// Accept the key as Base64 (openssl rand -base64 32) or hex (openssl rand -hex 32).
function appKey(value = "") {
  const text = value.trim();
  return /^[0-9a-f]{64}$/i.test(text)
    ? Buffer.from(text, "hex")
    : Buffer.from(text, "base64");
}
// Apartment details that never change, kept as a secret in Vercel (GUIDE_JSON).
let fixed;
function fixedGuide() {
  if (fixed !== undefined) return fixed;
  const text = process.env.GUIDE_JSON?.trim();
  fixed = null;
  if (text)
    try {
      fixed = guide(JSON.parse(text), true);
    } catch (e) {
      console.error("GUIDE_JSON is invalid", e?.message);
    }
  return fixed;
}
const paths = new Set([
  "login",
  "unlock",
  "admin/dashboard",
  "admin/guide",
  "admin/issue",
  "admin/revoke",
  "admin/block",
  "admin/logout",
  "admin/guide-reset",
  "admin/account",
  "admin/site",
  "admin/upload",
  "admin/photo-remove",
  "admin/export",
  "admin/import",
  "admin/home",
  "admin/resolve",
]);
// Most requests are tiny; settings and photos need more room.
const bodyLimit = { "admin/site": 600_000, "admin/upload": 4_200_000, "admin/import": 1_500_000 };
function sameHost(origin, host) {
  try {
    return typeof host === "string" && new URL(origin).host === host;
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Vercel-CDN-Cache-Control", "no-store");
  try {
    const route = req.query.route;
    if (route === "public" && req.method === "GET")
      return res
        .status(200)
        .json({ operator: process.env.PUBLIC_OPERATOR || "", tour: false });
    if (route === "site" && req.method === "GET") {
      const body = await publicSettings();
      res.setHeader("Cache-Control", "public, max-age=0, s-maxage=20, stale-while-revalidate=120");
      return res.status(200).json(body);
    }
    if (route === "photo" && req.method === "GET") {
      const key = req.query.k;
      if (typeof key !== "string" || !uploadKey.test(key)) throw new AccessError(404);
      const file = await get(photoPath(key, req.query.t === "1"), { access: "private" });
      if (!file || file.statusCode !== 200) throw new AccessError(404);
      const bytes = Buffer.from(await new Response(file.stream).arrayBuffer());
      const type = file.blob.contentType === "image/jpeg" ? "image/jpeg" : "image/webp";
      res.setHeader("Content-Type", type);
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      res.setHeader("Content-Disposition", "inline");
      return res.status(200).send(bytes);
    }
    if (!paths.has(route)) throw new AccessError(404);
    if (req.method !== "POST") throw new AccessError(405);
    const fetchSite = req.headers["sec-fetch-site"];
    if ((fetchSite && fetchSite !== "same-origin") || req.headers["x-comfort"] !== "1")
      throw new AccessError(403);
    // A browser that sends Origin must be on this same site.
    const origin = req.headers.origin;
    if (origin && !sameHost(origin, req.headers["x-forwarded-host"] || req.headers.host))
      throw new AccessError(403);
    if (req.headers["content-type"]?.split(";")[0] !== "application/json")
      throw new AccessError(415);
    // Some proxies forward the body without a Content-Length header.
    const length = req.headers["content-length"];
    if (length !== undefined && !(Number(length) <= (bodyLimit[route] || 32768)))
      throw new AccessError(413);
    limit(
      route,
      req.headers["x-vercel-forwarded-for"] || req.socket.remoteAddress,
    );
    const result = await execute({
      route,
      body: req.body,
      bearer: req.headers.authorization,
      store,
      key: appKey(process.env.APP_KEY),
      password: process.env.ADMIN_PASSWORD?.trim(),
      fixedGuide: fixedGuide(),
      site: siteStore,
    });
    if (route === "admin/site" || route === "admin/import") cachedSite.at = 0;
    return res.status(200).json(result);
  } catch (e) {
    res.setHeader("Cache-Control", "private, no-store");
    const status =
      e instanceof AccessError
        ? e.status
        : e instanceof SyntaxError
          ? 400
          : 503;
    if (!(e instanceof AccessError))
      console.error("guide api", e?.name, e?.message);
    return res
      .status(status)
      .json(e?.reason ? { status, reason: e.reason } : { status });
  }
}
