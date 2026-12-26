import { base44User, signIn } from "@/lib/auth/base44";
import { NextResponse, type NextRequest } from "next/server";
import { AUTH_ACCESS_COOKIE, AUTH_RETURN_TO_COOKIE } from "@/lib/auth/constants";
import {
  authCookieOptions,
  getCasdoorCallbackUrl,
  getCasdoorSdk,
  getLocalDevAccessToken,
  isCasdoorConfigured,
  isLocalDevAuthEnabled,
  sanitizeReturnTo,
  isBase44AuthEnabled,
} from "@/lib/auth/casdoor";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const returnTo = sanitizeReturnTo(request.nextUrl.searchParams.get("returnTo"));

  if (isBase44AuthEnabled()) {
    return NextResponse.redirect(new URL(`/login?returnTo=${encodeURIComponent(returnTo)}`, request.url));
  }

  if (!isCasdoorConfigured()) {
    if (isLocalDevAuthEnabled()) {
      const response = NextResponse.redirect(new URL(returnTo, request.url));
      response.cookies.set(AUTH_ACCESS_COOKIE, getLocalDevAccessToken(), authCookieOptions(60 * 60 * 24));
      response.cookies.delete(AUTH_RETURN_TO_COOKIE);
      return response;
    }

    return NextResponse.redirect(new URL(`/login?auth=not-configured&returnTo=${encodeURIComponent(returnTo)}`, request.url));
  }

  const signInUrl = getCasdoorSdk().getSignInUrl(getCasdoorCallbackUrl(request.url));
  const response = NextResponse.redirect(signInUrl);
  response.cookies.set(AUTH_RETURN_TO_COOKIE, returnTo, authCookieOptions(60 * 10));
  return response;
}

export async function POST(request: NextRequest) {
  if (!isBase44AuthEnabled() || request.headers.get("origin") !== new URL(request.url).origin) {
    return new NextResponse(null, { status: 403 });
  }
  const form = await request.formData().catch(() => null);
  const email = form?.get("email");
  const password = form?.get("password");
  const returnTo = sanitizeReturnTo(String(form?.get("returnTo") || "/"));
  const failure = new URL("/login", request.url);
  failure.searchParams.set("auth", "failed");
  failure.searchParams.set("returnTo", returnTo);
  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
    return NextResponse.redirect(failure, 303);
  }
  try {
    const token = await signIn(email.trim(), password);
    const user = token && await base44User(token);
    if (!token || !user || (/^\/admin(?:[/?#]|$)/.test(returnTo) && user.role !== "admin")) {
      return NextResponse.redirect(failure, 303);
    }
    const response = NextResponse.redirect(new URL(returnTo, request.url), 303);
    response.cookies.set(AUTH_ACCESS_COOKIE, token, authCookieOptions(8 * 60 * 60));
    response.cookies.delete(AUTH_RETURN_TO_COOKIE);
    return response;
  } catch {
    return NextResponse.redirect(failure, 303);
  }
}
