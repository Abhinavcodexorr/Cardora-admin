import "server-only";
import type { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/cookie-names";

export type Tokens = {
  accessToken: string;
  expiresIn: number; // seconds
  refreshToken: string;
  refreshExpiresAt: string;
};

/** URL of an admin endpoint on the backend, e.g. backendUrl("/customers"). */
export const backendUrl = (path: string) => `${env.API_BASE_URL}/api/v1/admin${path}`;

/** True when the browser reached us over HTTPS (also behind Vercel / a proxy). */
export const isHttps = (request: Request) =>
  request.headers.get("x-forwarded-proto") === "https" ||
  new URL(request.url).protocol === "https:";

export function setSessionCookies(res: NextResponse, t: Tokens, secure: boolean) {
  const base = {
    httpOnly: true, // JavaScript in the browser can never read the tokens
    sameSite: "lax" as const,
    secure, // only sent over HTTPS when the site itself is served over HTTPS
    path: "/",
  };
  res.cookies.set(ACCESS_COOKIE, t.accessToken, { ...base, maxAge: t.expiresIn });
  res.cookies.set(REFRESH_COOKIE, t.refreshToken, {
    ...base,
    expires: new Date(t.refreshExpiresAt),
  });
}

export function clearSessionCookies(res: NextResponse) {
  res.cookies.delete(ACCESS_COOKIE);
  res.cookies.delete(REFRESH_COOKIE);
}

/** The same JSON shape the backend uses for errors, for failures that never reached it. */
export const failure = (status: number, code: string, message: string) =>
  Response.json({ success: false, code, message }, { status });

// Refresh tokens rotate: using one twice signs the user out everywhere. When several requests
// fail at once with an expired access token they must share ONE refresh, so the result is kept
// for a few seconds (browsers may still send the old cookie until the response is applied).
const refreshes = new Map<string, Promise<Tokens | null>>();

export function refreshTokens(refreshToken: string): Promise<Tokens | null> {
  const running = refreshes.get(refreshToken);
  if (running) return running;

  const attempt = fetch(backendUrl("/auth/refresh"), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ refreshToken }),
    cache: "no-store",
  })
    .then(async (res) => (res.ok ? ((await res.json()).data.tokens as Tokens) : null))
    .catch(() => null);

  refreshes.set(refreshToken, attempt);
  setTimeout(() => refreshes.delete(refreshToken), 10_000);
  return attempt;
}
