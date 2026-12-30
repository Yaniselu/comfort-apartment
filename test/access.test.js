import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { execute } from "../server/stays.js";
import api from "../api/guide.js";

const sample = Object.fromEntries(
  "address apartment door entry parking ssid wifi quiet heat checkout contact notes"
    .split(" ")
    .map((k) => [k, "demo-" + k]),
);
const now = Date.parse("2026-03-26T14:00:00Z");
function setup() {
  let data;
  const store = {
    read: async () => data,
    write: async (bytes, etag) => {
      assert.equal(data?.etag, etag);
      data = { bytes, etag: (etag || 0) + 1 };
    },
  };
  const password = randomBytes(24).toString("hex");
  const key = randomBytes(32);
  const call = (route, body = {}, bearer, time = now) =>
    execute({ route, body, bearer, store, key, password, now: time });
  const login = async () =>
    "Bearer " + (await call("login", { username: "admin", password })).token;
  return { call, login, store };
}
test("session, encrypted snapshots, guest intervals, revocation", async () => {
  const { call, login, store } = setup();
  await assert.rejects(call("login", { username: "admin", password: "bad" }), {
    status: 401,
  });
  const auth = await login();
  await call("admin/guide", sample, auth);
  assert.equal((await store.read()).bytes.includes("demo-wifi"), false);
  const { stay, code } = await call(
    "admin/issue",
    { start: "2026-03-26T16:00", end: "2026-03-26T16:05" },
    auth,
  );
  // Issued in the morning for a stay that starts today: it works at once,
  // but not the evening before (00:00 Bucharest is 22:00 UTC in March).
  assert.ok(await call("unlock", { code }, null, Date.parse("2026-03-26T05:00:00Z")));
  await assert.rejects(
    call("unlock", { code }, null, Date.parse("2026-03-25T21:59:59Z")),
    { status: 401 },
  );
  assert.deepEqual((await call("unlock", { code })).guide, sample);
  await assert.rejects(call("unlock", { code }, null, now + 300000), {
    status: 401,
  });
  await call("admin/revoke", { id: stay.id }, auth);
  await assert.rejects(call("unlock", { code }), { status: 401 });
  await assert.rejects(call("admin/dashboard", {}, auth, now + 900000), {
    status: 401,
  });
  await call("admin/logout", {}, auth);
  await assert.rejects(call("admin/dashboard", {}, auth), { status: 401 });
});
test("reject truncated fields, unsupported times, damaged ciphertext and stale admin sessions", async () => {
  const { call, login, store } = setup();
  const old = await login(),
    auth = await login();
  await assert.rejects(call("admin/dashboard", {}, old), { status: 401 });
  await assert.rejects(call("admin/guide", { ...sample, wifi: " " }, auth), {
    status: 400,
  });
  await call("admin/guide", sample, auth);
  for (const start of ["2026-03-29T03:30", "2026-10-25T03:30"]) {
    await assert.rejects(
      call("admin/issue", { start, end: "2026-12-30T12:00" }, auth),
      { status: 400 },
    );
  }
  (await store.read()).bytes[30] ^= 1;
  await assert.rejects(call("admin/dashboard", {}, auth));
});
test("reject cross-site requests, large payloads and APIs without server secrets", async () => {
  const res = {
    setHeader() {},
    status(s) {
      this.s = s;
      return this;
    },
    json() {
      return this.s;
    },
  };
  const request = {
    query: { route: "login" },
    method: "POST",
    headers: {
      "x-comfort": "1",
      "sec-fetch-site": "cross-site",
      "content-length": "35000",
      "content-type": "application/json",
    },
    socket: {},
  };
  assert.equal(await api(request, res), 403);
  request.headers["sec-fetch-site"] = "same-origin";
  request.headers.host = "comfort.example";
  request.headers.origin = "https://evil.example";
  assert.equal(await api(request, res), 403);
  request.headers.origin = "https://comfort.example";
  assert.equal(await api(request, res), 413);
  request.headers["content-length"] = "25";
  assert.equal(await api(request, res), 503);
});
test("fixed apartment guide, guest labels and blocking codes", async () => {
  let data;
  const store = {
    read: async () => data,
    write: async (bytes, etag) => {
      data = { bytes, etag: (etag || 0) + 1 };
    },
  };
  const password = "short12";
  const key = randomBytes(32);
  const fixedGuide = { ...sample, notes: "" };
  const call = (route, body = {}, bearer) =>
    execute({ route, body, bearer, store, key, password, fixedGuide, now });
  const auth =
    "Bearer " + (await call("login", { username: " Admin ", password })).token;
  const dash = await call("admin/dashboard", {}, auth);
  assert.equal(dash.fixed, true);
  // The host can edit the server copy from the admin page and reset it.
  const changed = await call(
    "admin/guide",
    { ...sample, wifi: { ro: "parola-noua", en: "new-pass" } },
    auth,
  );
  assert.equal(changed.custom, true);
  assert.deepEqual(changed.guide.wifi, { ro: "parola-noua", en: "new-pass" });
  await assert.rejects(call("admin/guide", { ...sample, door: "" }, auth), { status: 400 });
  await assert.rejects(call("admin/guide", { ...sample, extra: "x" }, auth), { status: 400 });
  assert.equal((await call("admin/guide-reset", {}, auth)).custom, false);
  const { stay, code } = await call(
    "admin/issue",
    { start: "2026-03-26T14:00", end: "2026-03-28T12:00", label: "Maria" },
    auth,
  );
  assert.equal(stay.label, "Maria");
  assert.equal(stay.code, code);
  assert.equal((await call("unlock", { code })).guide.wifi, "demo-wifi");
  const blocked = await call("admin/block", { id: stay.id, blocked: true }, auth);
  assert.equal(blocked.stays[0].blocked, true);
  await assert.rejects(call("unlock", { code }), { status: 401 });
  await call("admin/block", { id: stay.id, blocked: false }, auth);
  assert.ok(await call("unlock", { code }));
  assert.equal(data.bytes.includes("demo-wifi"), false);
});
test("fixed guide accepts one text per language", async () => {
  const { guide } = await import("../server/stays.js");
  const g = guide(
    { address: "Str. X 1", door: "🔑1234", entry: { ro: "Sună", en: "Call", xx: "?" } },
    true,
  );
  assert.deepEqual(g.entry, { ro: "Sună", en: "Call" });
  assert.equal(g.door, "🔑1234");
  assert.equal(g.heat, "");
  assert.throws(() => guide({ address: "" }, true));
});

test("admin password chosen on the admin page", async () => {
  let data;
  const store = {
    read: async () => data,
    write: async (bytes, etag) => {
      data = { bytes, etag: (etag || 0) + 1 };
    },
  };
  const key = randomBytes(32);
  const call = (route, body = {}, bearer, password = "server-pass") =>
    execute({ route, body, bearer, store, key, password, now });
  const auth = "Bearer " + (await call("login", { username: "admin", password: "server-pass" })).token;
  await assert.rejects(
    call("admin/account", { current: "wrong", next: "a-new-password", username: "host" }, auth),
    { status: 403 },
  );
  await assert.rejects(
    call("admin/account", { current: "server-pass", next: "short", username: "host" }, auth),
    { status: 400 },
  );
  await call("admin/account", { current: "server-pass", next: "a-new-password", username: "Host" }, auth);
  // The old session ends and the old password stops working.
  await assert.rejects(call("admin/dashboard", {}, auth), { status: 401 });
  await assert.rejects(call("login", { username: "admin", password: "server-pass" }), { status: 401 });
  const token = (await call("login", { username: "host", password: "a-new-password" })).token;
  assert.equal((await call("admin/dashboard", {}, "Bearer " + token)).user, "host");
  assert.equal(data.bytes.includes("a-new-password"), false);
  // Changing ADMIN_PASSWORD in Vercel recovers a forgotten password.
  assert.ok(await call("login", { username: "admin", password: "recovery-pass" }, undefined, "recovery-pass"));
});

test("site settings are validated before they are saved", async () => {
  let data, file = { value: { settings: null, uploads: [] }, etag: undefined };
  const store = {
    read: async () => data,
    write: async (bytes, etag) => {
      data = { bytes, etag: (etag || 0) + 1 };
    },
  };
  const site = {
    read: async () => file,
    write: async (value) => {
      file = { value: JSON.parse(JSON.stringify(value)), etag: "e" };
    },
    putPhoto: async () => {},
    delPhoto: async () => {},
  };
  const key = randomBytes(32);
  const call = (route, body = {}, bearer) =>
    execute({ route, body, bearer, store, key, password: "server-pass", site, now });
  const auth = "Bearer " + (await call("login", { username: "admin", password: "server-pass" })).token;
  const good = {
    times: { checkin: "14:00", checkout: "10:30" },
    rating: { score: 9.6, count: 3, categories: [{ key: "cleanliness", score: 10 }] },
    reviews: [
      {
        name: "Ana", country: "ro", original: "ro", reviewed: "2026-12-01",
        stay: "2026-11", nights: 2, score: 10,
        title: { ro: "Super", en: "Great", xx: "dropped" },
      },
    ],
    hero: [{ room: "living", photo: "29", focus: "50% 50%" }],
    gallery: [{ photo: "29", room: "living", ro: "Living", en: "Living room" }],
    checkinPhoto: "34",
    missingPhoto: "25",
    secret: "dropped",
  };
  const saved = await call("admin/site", good, auth);
  assert.equal(saved.site.times.checkin, "14:00");
  assert.equal(saved.site.reviews[0].country, "RO");
  assert.equal(saved.site.reviews[0].title.xx, undefined);
  assert.equal(saved.site.secret, undefined);
  const content = await call("admin/site", {
    ...good,
    about: { ro: "Apartament", en: "Apartment", xx: "dropped" },
    rules: [{ icon: "ban", text: { ro: "Fără petreceri." } }],
    facilities: [{ icon: "wifi", text: { en: "Wi-Fi" } }],
    checklist: [{ ro: "Închide geamurile." }],
    booking: "ro/comfort-apartment-craiova1",
  }, auth);
  assert.equal(content.site.about.xx, undefined);
  assert.equal(content.site.rules[0].icon, "ban");
  for (const bad of [
    { ...good, rules: [{ icon: "<img>", text: { ro: "x" } }] },
    { ...good, rules: [{ icon: "ban", text: { bg: "only bulgarian" } }] },
    { ...good, about: { ro: "" } },
    { ...good, booking: "https://evil.example/x" },
    { ...good, booking: "ro/../../x" },
    { ...good, checklist: Array(21).fill({ ro: "x" }) },
    { ...good, times: { checkin: "25:00", checkout: "10:00" } },
    { ...good, hero: [{ room: "living", photo: "../etc", focus: "50% 50%" }] },
    { ...good, gallery: [{ photo: "javascript:x", room: "living" }] },
    { ...good, rating: { score: 11 } },
    { ...good, reviews: [{ ...good.reviews[0], name: "<script>".repeat(10) }] },
    { ...good, checkinPhoto: "u-00000000-0000-0000-0000-000000000000" },
  ])
    await assert.rejects(call("admin/site", bad, auth), { status: 400 });
  await assert.rejects(call("admin/site", good), { status: 401 });
  // Uploads must be real WebP pictures.
  await assert.rejects(call("admin/upload", { photo: "aGVsbG8=", thumb: "aGVsbG8=" }, auth), { status: 400 });
  const pic = Buffer.alloc(100);
  pic.write("RIFF", 0, "latin1");
  pic.write("WEBP", 8, "latin1");
  const up = await call("admin/upload", { photo: pic.toString("base64"), thumb: pic.toString("base64") }, auth);
  assert.match(up.key, /^u-[0-9a-f-]{36}$/);
  const used = await call("admin/site", { ...good, checkinPhoto: up.key }, auth);
  assert.equal(used.site.checkinPhoto, up.key);
  await assert.rejects(call("admin/photo-remove", { key: up.key }, auth), { status: 409 });
  await call("admin/site", good, auth);
  assert.deepEqual((await call("admin/photo-remove", { key: up.key }, auth)).uploads, []);
});

test("backup export and import", async () => {
  let data, file = { value: { settings: null, uploads: [] }, etag: undefined };
  const store = { read: async () => data, write: async (bytes, etag) => { data = { bytes, etag: (etag || 0) + 1 }; } };
  const site = {
    read: async () => JSON.parse(JSON.stringify(file)),
    write: async (value) => { file = { value: JSON.parse(JSON.stringify(value)), etag: "e" }; },
  };
  const key = randomBytes(32);
  const call = (route, body = {}, bearer) =>
    execute({ route, body, bearer, store, key, password: "server-pass", fixedGuide: sample, site, now });
  const auth = "Bearer " + (await call("login", { username: "admin", password: "server-pass" })).token;
  const { code } = await call("admin/issue", { start: "2026-03-26T14:00", end: "2026-03-28T12:00", label: "Maria" }, auth);
  const backup = await call("admin/export", {}, auth);
  assert.equal(backup.stays[0].code, code);
  await call("admin/revoke", { id: backup.stays[0].id }, auth);
  await assert.rejects(call("unlock", { code }), { status: 401 });
  const restored = await call("admin/import", { backup: JSON.parse(JSON.stringify(backup)) }, auth);
  assert.equal(restored.stays.length, 1);
  assert.ok(await call("unlock", { code }));
  for (const bad of [
    { ...backup, format: "x" },
    { ...backup, stays: [{ ...backup.stays[0], code: "<script>" }] },
    { ...backup, stays: [{ ...backup.stays[0], end: "nope" }] },
    { ...backup, guide: { address: { ro: "x" }, evil: "1" } },
  ])
    await assert.rejects(call("admin/import", { backup: bad }, auth), { status: 400 });
  await assert.rejects(call("admin/export", {}), { status: 401 });
});

test("places: validation, distances from the private apartment pin, short map links", async () => {
  let data, file = { value: { settings: null, uploads: [] }, etag: undefined };
  const store = { read: async () => data, write: async (bytes, etag) => { data = { bytes, etag: (etag || 0) + 1 }; } };
  const site = {
    read: async () => file,
    write: async (value) => { file = { value: JSON.parse(JSON.stringify(value)), etag: "e" }; },
    putPhoto: async () => {},
    delPhoto: async () => {},
  };
  const key = randomBytes(32);
  const call = (route, body = {}, bearer) =>
    execute({ route, body, bearer, store, key, password: "server-pass", site, now });
  const auth = "Bearer " + (await call("login", { username: "admin", password: "server-pass" })).token;
  const base = {
    times: { checkin: "15:00", checkout: "11:00" },
    hero: [{ room: "living", photo: "29", focus: "50% 50%" }],
    gallery: [],
    checkinPhoto: "34",
    missingPhoto: "25",
  };
  const centre = { name: { ro: "Centrul Vechi", en: "Old Town" }, note: { ro: "Terase" }, cat: 1, icon: "museum", photo: "centre", query: "Strada Frații Buzești", point: "44.31539,23.79927", km: 3 };
  // Without the apartment pin the host's own distance is kept.
  let r = await call("admin/site", { ...base, places: [centre, { ...centre, point: undefined, km: null, name: { en: "Pharmacies" } }] }, auth);
  assert.equal(r.site.places[0].km, 3);
  assert.equal(r.site.places[1].km, null);
  for (const bad of [
    { ...centre, cat: 9 },
    { ...centre, icon: "<svg>" },
    { ...centre, photo: "../x" },
    { ...centre, name: { bg: "only bulgarian" } },
    { ...centre, query: "" },
    { ...centre, point: "91,200" },
    { ...centre, point: "40.71,-74.00" },
    { ...centre, point: "44.3;alert(1)" },
    { ...centre, km: -1 },
    { ...centre, km: "3" },
  ]) await assert.rejects(call("admin/site", { ...base, places: [bad] }, auth), { status: 400 }, JSON.stringify(bad));
  await assert.rejects(call("admin/site", { ...base, places: Array(61).fill(centre) }, auth), { status: 400 });
  // The apartment pin: distances are worked out, the pin stays private.
  await assert.rejects(call("admin/home", { point: "not a pin" }, auth), { status: 400 });
  const home = "44.30300,23.78000";
  r = await call("admin/home", { point: home }, auth);
  assert.equal(r.home, home);
  assert.equal(r.site.places[0].km, 3); // ≈ 2.1 km straight × 1.3 → 3
  assert.equal(JSON.stringify(r.site).includes("44.303"), false);
  assert.equal(JSON.stringify(file).includes("44.303"), false);
  assert.equal(data.bytes.includes("44.303"), false);
  r = await call("admin/site", { ...base, places: [{ ...centre, point: "44.31881,23.88910", km: 1 }] }, auth);
  assert.equal(r.site.places[0].km, 12); // ≈ 8.9 km straight × 1.3
  // Backups keep the pin; a restore brings it back.
  const backup = await call("admin/export", {}, auth);
  assert.equal(backup.home, home);
  await call("admin/home", { point: null }, auth);
  assert.equal((await call("admin/dashboard", {}, auth)).home, null);
  await call("admin/import", { backup }, auth);
  assert.equal((await call("admin/dashboard", {}, auth)).home, home);
  // Short links: only Google's map hosts, only the redirect target is read.
  const real = globalThis.fetch;
  const seen = [];
  globalThis.fetch = async (url) => {
    seen.push(url);
    return new Response(null, { status: 302, headers: { location: "https://www.google.com/maps/place/Parcul+Romanescu/@44.3,23.7,17z/data=!3d44.30156!4d23.79996" } });
  };
  try {
    const out = await call("admin/resolve", { url: "https://maps.app.goo.gl/abc123" }, auth);
    assert.match(out.url, /!3d44\.30156!4d23\.79996/);
    assert.deepEqual(seen, ["https://maps.app.goo.gl/abc123"]);
    for (const url of ["http://maps.app.goo.gl/x", "https://evil.example/maps", "https://169.254.169.254/", "file:///etc/passwd", 42])
      await assert.rejects(call("admin/resolve", { url }, auth), { status: 400 }, String(url));
    globalThis.fetch = async () => new Response(null, { status: 302, headers: { location: "https://evil.example/" } });
    await assert.rejects(call("admin/resolve", { url: "https://maps.app.goo.gl/abc123" }, auth), { status: 400 });
    await assert.rejects(call("admin/resolve", { url: "https://maps.app.goo.gl/abc123" }), { status: 401 });
  } finally {
    globalThis.fetch = real;
  }
});

test("a new real review is added once to an already saved site", async () => {
  let data, file = { value: { settings: null, uploads: [] }, etag: undefined };
  const store = { read: async () => data, write: async (bytes, etag) => { data = { bytes, etag: (etag || 0) + 1 }; } };
  const site = {
    read: async () => file,
    write: async (value) => { file = { value: JSON.parse(JSON.stringify(value)), etag: "e" }; },
    putPhoto: async () => {},
    delPhoto: async () => {},
  };
  const key = randomBytes(32);
  const call = (route, body = {}, bearer) =>
    execute({ route, body, bearer, store, key, password: "server-pass", site, now });
  const auth = "Bearer " + (await call("login", { username: "admin", password: "server-pass" })).token;
  const old = { name: "Ana", country: "ro", original: "ro", reviewed: "2026-12-01", stay: "2026-11", nights: 2, score: 9, title: { ro: "Bine" } };
  const base = { times: { checkin: "15:00", checkout: "11:00" }, hero: [{ room: "living", photo: "29", focus: "50% 50%" }], gallery: [], checkinPhoto: "34", missingPhoto: "25" };
  // A site saved before the review existed.
  file = { value: { settings: { ...base, reviews: [{ ...old, id: "8a1ff1f5-45e3-4f36-aebf-1d9d02a4b004", country: "RO" }] }, uploads: [] }, etag: "e" };
  let dash = await call("admin/dashboard", {}, auth);
  assert.deepEqual(dash.site.reviews.map((r) => r.name), ["Kaloyan", "Ana"]);
  assert.equal(dash.site.reviews[0].title.en, "Perfect apartment. I recommend it for everyone who want to go to Craiova.");
  // Saving keeps it; deleting it keeps it deleted.
  await call("admin/site", { ...base, reviews: dash.site.reviews }, auth);
  assert.equal(file.value.settings.reviews.length, 2);
  await call("admin/site", { ...base, reviews: dash.site.reviews.slice(1) }, auth);
  dash = await call("admin/dashboard", {}, auth);
  assert.deepEqual(dash.site.reviews.map((r) => r.name), ["Ana"]);
});
