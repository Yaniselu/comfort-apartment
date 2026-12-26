import { get, put, BlobPreconditionFailedError } from "@vercel/blob";
import { AccessError, execute, guide } from "../server/stays.js";

const filename = "comfort/guide-v1.enc";
const store = {
  async read() {
    const res = await get(filename, { access: "private", useCache: false });
    if (!res) return null;
    if (res.statusCode !== 200 || !res.blob.etag) throw new AccessError(503);
    return {
      bytes: Buffer.from(await new Response(res.stream).arrayBuffer()),
      etag: res.blob.etag,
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
]);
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
    if (!paths.has(route)) throw new AccessError(404);
    if (req.method !== "POST") throw new AccessError(405);
    const site = req.headers["sec-fetch-site"];
    if ((site && site !== "same-origin") || req.headers["x-comfort"] !== "1")
      throw new AccessError(403);
    // A browser that sends Origin must be on this same site.
    const origin = req.headers.origin;
    if (origin && !sameHost(origin, req.headers["x-forwarded-host"] || req.headers.host))
      throw new AccessError(403);
    if (req.headers["content-type"]?.split(";")[0] !== "application/json")
      throw new AccessError(415);
    // Some proxies forward the body without a Content-Length header.
    const length = req.headers["content-length"];
    if (length !== undefined && !(Number(length) <= 32768))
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
    });
    return res.status(200).json(result);
  } catch (e) {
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
