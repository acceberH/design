import { createHmac, timingSafeEqual } from "crypto";

const SESSION_TTL = 60 * 60 * 24 * 14;
const SESSION_COOKIE = "openpromo_access";

type SessionPayload = {
  exp: number;
};

function secret() {
  return process.env.OPENPROMO_PASSWORD;
}

function signature(payload: string, key: string) {
  return createHmac("sha256", key).update(payload).digest("base64url");
}

export function passwordsMatch(value: string) {
  const expected = secret();
  if (!expected) return false;

  const submitted = Buffer.from(value);
  const configured = Buffer.from(expected);
  return submitted.length === configured.length && timingSafeEqual(submitted, configured);
}

export function createOpenPromoSession() {
  const key = secret();
  if (!key) throw new Error("OPENPROMO_PASSWORD is not configured");

  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + SESSION_TTL * 1000 } satisfies SessionPayload)).toString("base64url");
  return `${payload}.${signature(payload, key)}`;
}

export function isValidOpenPromoSession(token: string | undefined) {
  const key = secret();
  if (!token || !key) return false;

  const [payload, providedSignature, ...rest] = token.split(".");
  if (!payload || !providedSignature || rest.length > 0) return false;

  const expectedSignature = signature(payload, key);
  const supplied = Buffer.from(providedSignature);
  const expected = Buffer.from(expectedSignature);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return false;

  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as SessionPayload;
    return Number.isFinite(session.exp) && session.exp > Date.now();
  } catch {
    return false;
  }
}

export { SESSION_COOKIE, SESSION_TTL };
