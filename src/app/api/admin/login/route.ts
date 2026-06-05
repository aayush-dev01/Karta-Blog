import { NextResponse } from "next/server";
import {
  ADMIN_LOGIN_ATTEMPT_COOKIE,
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_MAX_AGE_SECONDS,
  createAdminSessionValue,
  createSignedLoginAttemptValue,
  hasAdminSessionSecret,
  isAdminConfigured,
  readSignedLoginAttemptValue,
  verifyAdminPassword,
} from "@/lib/admin-auth";

const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_BLOCK_MS = 15 * 60 * 1000;

function getAttemptState(rawValue?: string) {
  const current = readSignedLoginAttemptValue(rawValue);
  if (!current) {
    return null;
  }

  if (current.blockedUntil && current.blockedUntil <= Date.now()) {
    return null;
  }

  return current;
}

function isRateLimited(rawValue?: string) {
  const current = getAttemptState(rawValue);
  return Boolean(current?.blockedUntil && current.blockedUntil > Date.now());
}

function recordFailedAttempt(rawValue?: string) {
  const now = Date.now();
  const current = getAttemptState(rawValue);

  if (!current || now - current.windowStartedAt > LOGIN_WINDOW_MS) {
    return {
      count: 1,
      windowStartedAt: now,
    };
  }

  const nextCount = current.count + 1;
  return {
    count: nextCount,
    windowStartedAt: current.windowStartedAt,
    blockedUntil: nextCount >= MAX_LOGIN_ATTEMPTS ? now + LOGIN_BLOCK_MS : undefined,
  };
}

export async function POST(request: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.redirect(new URL("/admin/login?error=config", request.url));
  }

  if (process.env.NODE_ENV === "production" && !hasAdminSessionSecret()) {
    return NextResponse.redirect(new URL("/admin/login?error=config", request.url));
  }

  const cookieHeader = request.headers.get("cookie") ?? "";
  const attemptCookieValue = cookieHeader
    .split(";")
    .map((entry) => entry.trim())
    .find((entry) => entry.startsWith(`${ADMIN_LOGIN_ATTEMPT_COOKIE}=`))
    ?.slice(ADMIN_LOGIN_ATTEMPT_COOKIE.length + 1);

  if (isRateLimited(attemptCookieValue)) {
    return NextResponse.redirect(new URL("/admin/login?error=rate", request.url));
  }

  const formData = await request.formData();
  const password = String(formData.get("password") || "");

  if (!verifyAdminPassword(password)) {
    const response = NextResponse.redirect(new URL("/admin/login?error=1", request.url));
    const nextAttemptState = recordFailedAttempt(attemptCookieValue);

    response.cookies.set({
      name: ADMIN_LOGIN_ATTEMPT_COOKIE,
      value: createSignedLoginAttemptValue(nextAttemptState),
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      maxAge: Math.ceil(LOGIN_BLOCK_MS / 1000),
      path: "/",
    });

    return response;
  }

  const response = NextResponse.redirect(new URL("/admin", request.url));
  response.cookies.set({
    name: ADMIN_SESSION_COOKIE,
    value: createAdminSessionValue(),
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
    path: "/",
  });
  response.cookies.set({
    name: ADMIN_LOGIN_ATTEMPT_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
    path: "/",
  });
  return response;
}
