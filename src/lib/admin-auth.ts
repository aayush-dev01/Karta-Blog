import crypto from "node:crypto";

export const ADMIN_SESSION_COOKIE = "karta_admin_session";
export const ADMIN_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;
export const ADMIN_LOGIN_ATTEMPT_COOKIE = "karta_admin_login";
const DEFAULT_ADMIN_PASSWORD = "E+DEgvGIPhfDSHCAFnZq1IZZoyP3v+bb";
const DEFAULT_ADMIN_SESSION_SECRET = "dev-session-secret-karta-2026";

type SignedCookiePayload = {
  value: string;
  signature: string;
};

type LoginAttemptState = {
  count: number;
  windowStartedAt: number;
  blockedUntil?: number;
};

function getAdminPassword() {
  return process.env.ADMIN_PASSWORD?.trim() ?? DEFAULT_ADMIN_PASSWORD;
}

function getSessionSecret() {
  return process.env.ADMIN_SESSION_SECRET?.trim() ?? DEFAULT_ADMIN_SESSION_SECRET;
}

function isProduction() {
  return process.env.NODE_ENV === "production";
}

export function hasAdminSessionSecret() {
  return Boolean(getSessionSecret());
}

export function isAdminConfigured() {
  const hasPassword = Boolean(getAdminPassword());
  return hasPassword && (!isProduction() || hasAdminSessionSecret());
}

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

function signSessionPayload(payload: string) {
  const secret = getSessionSecret();

  if (!secret) {
    throw new Error("ADMIN_SESSION_SECRET is not configured.");
  }

  return crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");
}

export function verifyAdminPassword(password: string) {
  const adminPassword = getAdminPassword();
  return Boolean(adminPassword) && safeEqual(password, adminPassword);
}

export function createAdminSessionValue() {
  if (!isAdminConfigured()) {
    return "";
  }

  const issuedAt = Date.now().toString(36);
  const nonce = crypto.randomBytes(12).toString("hex");
  const payload = `${issuedAt}.${nonce}`;
  const signature = signSessionPayload(payload);

  return `${payload}.${signature}`;
}

function splitSignedCookieValue(rawValue?: string): SignedCookiePayload | null {
  if (!rawValue) {
    return null;
  }

  const lastSeparator = rawValue.lastIndexOf(".");
  if (lastSeparator <= 0 || lastSeparator === rawValue.length - 1) {
    return null;
  }

  return {
    value: rawValue.slice(0, lastSeparator),
    signature: rawValue.slice(lastSeparator + 1),
  };
}

function verifySignedCookie(rawValue?: string) {
  const parsed = splitSignedCookieValue(rawValue);
  if (!parsed || !isAdminConfigured()) {
    return null;
  }

  const expectedSignature = signSessionPayload(parsed.value);
  if (!safeEqual(parsed.signature, expectedSignature)) {
    return null;
  }

  return parsed.value;
}

export function createSignedLoginAttemptValue(state: LoginAttemptState) {
  if (!isAdminConfigured()) {
    return "";
  }

  const value = Buffer.from(JSON.stringify(state), "utf8").toString("base64url");
  return `${value}.${signSessionPayload(value)}`;
}

export function readSignedLoginAttemptValue(rawValue?: string): LoginAttemptState | null {
  const verifiedValue = verifySignedCookie(rawValue);
  if (!verifiedValue) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(verifiedValue, "base64url").toString("utf8")
    ) as Partial<LoginAttemptState>;

    if (
      typeof parsed.count !== "number" ||
      typeof parsed.windowStartedAt !== "number" ||
      !Number.isFinite(parsed.count) ||
      !Number.isFinite(parsed.windowStartedAt)
    ) {
      return null;
    }

    const blockedUntil =
      typeof parsed.blockedUntil === "number" && Number.isFinite(parsed.blockedUntil)
        ? parsed.blockedUntil
        : undefined;

    return {
      count: parsed.count,
      windowStartedAt: parsed.windowStartedAt,
      blockedUntil,
    };
  } catch {
    return null;
  }
}

export function isAdminSessionValid(value?: string) {
  if (!value || !isAdminConfigured()) {
    return false;
  }

  const [issuedAtToken, nonce, signature] = value.split(".");
  if (!issuedAtToken || !nonce || !signature) {
    return false;
  }

  const issuedAt = parseInt(issuedAtToken, 36);
  if (!Number.isFinite(issuedAt)) {
    return false;
  }

  if (Date.now() - issuedAt > ADMIN_SESSION_MAX_AGE_SECONDS * 1000) {
    return false;
  }

  const expectedSignature = signSessionPayload(`${issuedAtToken}.${nonce}`);
  return safeEqual(signature, expectedSignature);
}
