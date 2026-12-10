import { type NextRequest, NextResponse } from "next/server";
import { REFRESH_COOKIE } from "@/lib/cookie-names";
import { backendUrl, clearSessionCookies } from "@/lib/session";

/** Ends the session on the backend (best effort) and clears the cookies. */
export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (refreshToken) {
    await fetch(backendUrl("/auth/logout"), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
    }).catch(() => undefined);
  }
  const res = NextResponse.json({ success: true });
  clearSessionCookies(res);
  return res;
}
