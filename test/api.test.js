// The real API handler, as a browser calls it, with Vercel Blob replaced by memory.
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

const files = new Map();
class BlobPreconditionFailedError extends Error {}
class BlobNotFoundError extends Error {}
mock.module("@vercel/blob", {
  namedExports: {
    BlobPreconditionFailedError,
    BlobNotFoundError,
    async head(name) {
      const f = files.get(name);
      if (!f) throw new BlobNotFoundError();
      return { etag: f.etag };
    },
    async get(name) {
      const f = files.get(name);
      if (!f) return null;
      // Like the real store: a compressed download carries another ETag.
      return { statusCode: 200, blob: { etag: 'W/"' + f.etag + '-gzip"', contentType: f.type }, stream: new Blob([f.bytes]).stream() };
    },
    async put(name, bytes, options) {
      const f = files.get(name);
      if (f && !options.allowOverwrite) throw new Error("exists");
      if (options.ifMatch && f?.etag !== options.ifMatch) throw new BlobPreconditionFailedError();
      files.set(name, { bytes: Buffer.from(bytes), etag: String(Math.random()), type: options.contentType });
    },
    async del(names) {
      for (const n of [names].flat()) files.delete(n);
    },
  },
});
process.env.APP_KEY = randomBytes(32).toString("base64");
process.env.ADMIN_PASSWORD = "server-pass";
const { default: api } = await import("../api/guide.js");

function call(route, body, token, method = "POST", query = {}) {
  const req = {
    query: { route, ...query },
    method,
    body,
    headers: {
      "x-comfort": "1",
      "sec-fetch-site": "same-origin",
      origin: "https://comfort.example",
      host: "comfort.example",
      "content-type": "application/json",
      ...(token ? { authorization: "Bearer " + token } : {}),
    },
    socket: { remoteAddress: "127.0.0.1" },
  };
  return new Promise((resolve) => {
    const res = {
      headers: {},
      setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
      status(s) { this.s = s; return this; },
      json(b) { resolve({ status: this.s, body: b, headers: this.headers }); },
      send(b) { resolve({ status: this.s, body: b, headers: this.headers }); },
    };
    api(req, res);
  });
}

test("a browser can sign in, open the dashboard and save site settings", async () => {
  const login = await call("login", { username: "admin", password: "server-pass" });
  assert.equal(login.status, 200);
  const dash = await call("admin/dashboard", {}, login.body.token);
  assert.equal(dash.status, 200);
  assert.equal(dash.body.site, null);
  const settings = {
    times: { checkin: "14:00", checkout: "10:00" },
    rating: { score: 9.5, count: 2, categories: [] },
    reviews: [],
    hero: [{ room: "living", photo: "29", focus: "50% 50%" }],
    gallery: [{ photo: "29", room: "living", ro: "Living", en: "Living room" }],
    checkinPhoto: "34",
    missingPhoto: "25",
  };
  const saved = await call("admin/site", settings, login.body.token);
  assert.equal(saved.status, 200);
  const pub = await call("site", undefined, undefined, "GET");
  assert.equal(pub.status, 200);
  assert.equal(pub.body.site.times.checkin, "14:00");
  assert.match(pub.headers["cache-control"], /public/);
  const missing = await call("photo", undefined, undefined, "GET", { k: "u-00000000-0000-0000-0000-000000000000" });
  assert.equal(missing.status, 404);
});

test("photos can be uploaded, used and removed one after another", async () => {
  const token = (await call("login", { username: "admin", password: "server-pass" })).body.token;
  // A tiny valid WebP: "RIFF" size "WEBP" and padding.
  const webp = Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WEBPVP8 "), Buffer.alloc(80)]).toString("base64");
  const keys = [];
  for (let i = 0; i < 3; i++) {
    const r = await call("admin/upload", { photo: webp, thumb: webp }, token);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    keys.push(r.body.key);
    assert.equal(r.body.uploads.length, i + 1);
  }
  const settings = {
    times: { checkin: "15:00", checkout: "11:00" },
    hero: [{ room: "living", photo: keys[0], focus: "50% 50%" }],
    gallery: [{ photo: keys[1], room: "living", ro: "Living" }],
    checkinPhoto: "34",
    missingPhoto: "25",
  };
  for (let i = 0; i < 3; i++) assert.equal((await call("admin/site", settings, token)).status, 200);
  const shown = await call("photo", undefined, undefined, "GET", { k: keys[0] });
  assert.equal(shown.status, 200);
  // A photo in use cannot be removed, and the admin is told why.
  const used = await call("admin/photo-remove", { key: keys[0] }, token);
  assert.equal(used.status, 409);
  assert.equal(used.body.reason, "photo-used");
  const removed = await call("admin/photo-remove", { key: keys[2] }, token);
  assert.equal(removed.status, 200);
  assert.equal(removed.body.uploads.length, 2);
  const dash = await call("admin/dashboard", {}, token);
  assert.equal(dash.body.site.hero[0].photo, keys[0]);
  assert.equal(dash.body.uploads.length, 2);
});
