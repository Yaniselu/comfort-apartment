import {
  createCipheriv,
  createDecipheriv,
  createHash,
  timingSafeEqual,
  randomBytes,
  randomUUID,
} from "node:crypto";
import { Temporal } from "@js-temporal/polyfill";

export class AccessError extends Error {
  constructor(status, reason) {
    super("Request refused");
    this.status = status;
    this.reason = reason;
  }
}
function check(condition, status = 400) {
  if (!condition) throw new AccessError(status);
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
function guide(body) {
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
  now = Date.now(),
}) {
  // Distinct reasons let the admin page explain a deployment mistake.
  if (key.length !== 32) throw new AccessError(503, "app-key");
  if (
    typeof password !== "string" ||
    password.length < 24 ||
    password.length > 128
  )
    throw new AccessError(503, "admin-password");
  check(body && typeof body === "object" && !Array.isArray(body));
  if (route === "login") {
    check(typeof body.password === "string" && body.password.length <= 128);
    check(
      matches(digest(password), body.password.trim()) &&
        typeof body.username === "string" &&
        body.username.trim().toLowerCase() === "admin",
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
        Date.parse(stay.start) <= now &&
        now < Date.parse(stay.end) &&
        data.guide,
      401,
    );
    return {
      guide: data.guide,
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
      data.guide = guide(body);
      dirty = true;
      break;
    case "admin/issue": {
      check(data.guide && Object.keys(data.grants).length < 500, 409);
      const from = localTime(body.start),
        to = localTime(body.end);
      check(from < to && to > now && to <= now + 1095 * 86400000);
      const code = Array.from(
        randomBytes(12),
        (n) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n & 31],
      ).join("");
      const stay = {
        id: randomUUID(),
        start: new Date(from).toISOString(),
        end: new Date(to).toISOString(),
      };
      data.grants[digest(code)] = stay;
      await save();
      return { stay, code: code.match(/.{4}/g).join("-") };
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
    default:
      throw new AccessError(404);
  }
  if (dirty) await save();
  return {
    guide: data.guide,
    stays: Object.values(data.grants).sort((a, b) =>
      a.start.localeCompare(b.start),
    ),
  };
}
