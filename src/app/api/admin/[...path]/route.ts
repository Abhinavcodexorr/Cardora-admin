import { type NextRequest, NextResponse } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/cookie-names";
import {
  backendUrl,
  clearSessionCookies,
  failure,
  isHttps,
  refreshTokens,
  setSessionCookies,
  type Tokens,
} from "@/lib/session";

/**
 * Forwards /api/admin/<path> to the backend's /api/v1/admin/<path> with the signed-in
 * admin's token. If the access token has expired it is renewed once, transparently.
 */
async function forward(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  const target = backendUrl(`/${path.join("/")}${request.nextUrl.search}`);
  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const body = hasBody ? await request.arrayBuffer() : undefined; // buffered so it can be re-sent after a refresh

  const send = (accessToken: string) => {
    const headers = new Headers({ authorization: `Bearer ${accessToken}` });
    const contentType = request.headers.get("content-type");
    if (contentType) headers.set("content-type", contentType); // keeps the multipart boundary for uploads
    return fetch(target, { method: request.method, headers, body, cache: "no-store" });
  };

  let accessToken = request.cookies.get(ACCESS_COOKIE)?.value ?? "";
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  let renewed: Tokens | null = null;

  const renew = async () => {
    renewed = refreshToken ? await refreshTokens(refreshToken) : null;
    if (renewed) accessToken = renewed.accessToken;
    return renewed;
  };

  try {
    if (!accessToken && !(await renew())) return signedOut();

    let upstream = await send(accessToken);
    if (upstream.status === 401 && !renewed) {
      if (!(await renew())) return signedOut();
      upstream = await send(accessToken);
    }

    const headers = new Headers();
    for (const name of ["content-type", "content-disposition", "content-length"]) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
    const res = new NextResponse(upstream.body, { status: upstream.status, headers });
    if (renewed) setSessionCookies(res, renewed, isHttps(request));
    return res;
  } catch {
    return failure(
      503,
      "SERVICE_UNAVAILABLE",
      "Cannot reach the Cardora API. Please try again.",
    );
  }
}

function signedOut() {
  const res = NextResponse.json(
    {
      success: false,
      code: "UNAUTHORIZED",
      message: "Your session has ended. Please sign in again.",
    },
    { status: 401 },
  );
  clearSessionCookies(res);
  return res;
}

export {
  forward as GET,
  forward as POST,
  forward as PATCH,
  forward as PUT,
  forward as DELETE,
};
