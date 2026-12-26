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
  await assert.rejects(call("admin/guide", sample, auth), { status: 409 });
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
