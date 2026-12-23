import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getApiRateLimitPolicy } from "@/lib/security/api-rate-limit";

function getClientAddress(request: NextRequest): string {
  if (process.env.VERCEL !== "1" && process.env.CATALOVE_TRUST_PROXY_IP_HEADER !== "true") return "unknown";
  const trustedProxyAddress = request.headers.get("x-real-ip")?.trim();
  if (trustedProxyAddress && trustedProxyAddress.length <= 64 && /^[0-9a-fA-F:.]+$/.test(trustedProxyAddress)) {
    return trustedProxyAddress;
  }
  return "unknown";
}

async function hashClientAddress(address: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(address));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function enforceApiRateLimit(request: NextRequest): Promise<NextResponse | null> {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "API sedang disiapkan." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    return NextResponse.json({ error: "API sedang disiapkan." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }

  const { bucket, limit, windowSeconds } = getApiRateLimitPolicy(request.method, request.nextUrl.pathname);
  const subjectHash = await hashClientAddress(getClientAddress(request), serviceRoleKey);
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;

  try {
    const response = await fetch(new URL("/rest/v1/rpc/catalove_consume_api_rate_limit", supabaseUrl), {
      method: "POST",
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        p_bucket: bucket,
        p_subject_hash: subjectHash,
        p_limit: limit,
        p_window_seconds: windowSeconds,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(4_000),
    });
    if (!response.ok) throw new Error("Rate limiter unavailable");

    const payload = await response.json() as { allowed?: boolean; remaining?: number; reset_at?: string }[] | { allowed?: boolean; remaining?: number; reset_at?: string };
    const result = Array.isArray(payload) ? payload[0] : payload;
    if (typeof result?.allowed !== "boolean" || typeof result.reset_at !== "string") {
      throw new Error("Rate limiter response invalid");
    }
    if (result.allowed) return null;

    const retryAfterSeconds = Math.max(1, Math.ceil((Date.parse(result.reset_at) - Date.now()) / 1000));
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba lagi sebentar." },
      {
        status: 429,
        headers: {
          "Cache-Control": "no-store",
          "Retry-After": String(retryAfterSeconds),
          "X-RateLimit-Limit": String(limit),
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": String(Math.ceil(Date.parse(result.reset_at) / 1000)),
        },
      },
    );
  } catch {
    return NextResponse.json({ error: "API sedang tidak tersedia." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/api" || pathname.startsWith("/api/")) {
    const rateLimitResponse = await enforceApiRateLimit(request);
    if (rateLimitResponse) return rateLimitResponse;
  }

  const tenantRoute = pathname.match(/^\/s\/([^/]+)(\/.*)?$/);
  if (tenantRoute) {
    const [, slug, remainder = "/"] = tenantRoute;
    if (!/^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$/.test(slug) || remainder.startsWith("/admin")) {
      return new NextResponse("Not Found", { status: 404 });
    }
    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = remainder || "/";
    const headers = new Headers(request.headers);
    headers.set("x-catalove-store-slug", slug);
    const response = NextResponse.rewrite(rewriteUrl, { request: { headers } });
    response.cookies.set("catalove_store_slug", slug, {
      httpOnly: true,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return response;
  }

  const cookieSlug = request.cookies.get("catalove_store_slug")?.value;
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  const isApi = pathname.startsWith("/api/");
  if (!isAdmin && !isApi && cookieSlug && /^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$/.test(cookieSlug)) {
    const tenantUrl = request.nextUrl.clone();
    tenantUrl.pathname = `/s/${cookieSlug}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(tenantUrl, 307);
  }

  const headers = new Headers(request.headers);
  if (cookieSlug && /^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$/.test(cookieSlug)) {
    headers.set("x-catalove-store-slug", cookieSlug);
  }

  // Canvas mode is a private editing preview, not a second public landing page.
  if (pathname === "/" && request.nextUrl.searchParams.get("canvas") === "1") {
    const response = NextResponse.next({ request: { headers } });
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }

  // Auth flows are public; the reset form can only change a password when the
  // one-time recovery code has established a valid Supabase session.
  const isPublicAdminAuthPage = [
    "/admin/login",
    "/admin/register",
    "/admin/checkout",
    "/admin/forgot-password",
    "/admin/reset-password",
  ].includes(pathname);
  if (!isAdmin || isPublicAdminAuthPage) {
    return NextResponse.next({ request: { headers } });
  }

  // Verify admin access only with a Supabase Auth session.
  if (isSupabaseConfigured()) {
    let response = NextResponse.next({
      request: {
        headers: request.headers,
      },
    });

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return request.cookies.get(name)?.value;
          },
          set(name: string, value: string, options: CookieOptions) {
            request.cookies.set({ name, value, ...options });
            response = NextResponse.next({
              request: {
                headers: request.headers,
              },
            });
            response.cookies.set({ name, value, ...options });
          },
          remove(name: string, options: CookieOptions) {
            request.cookies.set({ name, value: "", ...options });
            response = NextResponse.next({
              request: {
                headers: request.headers,
              },
            });
            response.cookies.set({ name, value: "", ...options });
          },
        },
      }
    );

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const { data: membership, error: membershipError } = await supabase
      .from("store_memberships")
      .select("store_id")
      .limit(1)
      .maybeSingle();
    if (membershipError || !membership) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      loginUrl.searchParams.set("reason", membershipError ? "access-check-failed" : "access-denied");
      return NextResponse.redirect(loginUrl);
    }

    return response;
  }

  // Without Supabase Auth, keep admin routes inaccessible.
  const loginUrl = new URL("/admin/login", request.url);
  loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/api/:path*", "/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
