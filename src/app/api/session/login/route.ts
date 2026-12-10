import { NextResponse } from "next/server";
import { backendUrl, failure, isHttps, setSessionCookies } from "@/lib/session";

/** Signs in against the backend and keeps the tokens in httpOnly cookies. */
export async function POST(request: Request) {
  const credentials = await request.json().catch(() => null);

  let upstream: Response;
  try {
    upstream = await fetch(backendUrl("/auth/login"), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(credentials),
      cache: "no-store",
    });
  } catch {
    return failure(
      503,
      "SERVICE_UNAVAILABLE",
      "Cannot reach the Cardora API. Please try again.",
    );
  }

  const body = await upstream.json();
  if (!body.success) return NextResponse.json(body, { status: upstream.status });

  // Tokens stay in cookies; the browser only gets the user.
  const res = NextResponse.json({ success: true, data: { user: body.data.user } });
  setSessionCookies(res, body.data.tokens, isHttps(request));
  return res;
}
