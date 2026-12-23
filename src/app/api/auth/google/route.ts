import { NextRequest, NextResponse } from "next/server";
import { getGoogleOAuthDestination, getGoogleOAuthOrigin } from "@/lib/auth/google-oauth";
import { getServerSupabase } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const origin = getGoogleOAuthOrigin();
  if (!origin || request.nextUrl.origin !== origin) {
    return NextResponse.json({ error: "Login Google tidak tersedia di alamat ini." }, { status: 404 });
  }

  const next = getGoogleOAuthDestination(request.nextUrl.searchParams.get("next"));
  const callback = new URL("/api/auth/google/callback", origin);
  callback.searchParams.set("next", next);
  const failure = new URL(next === "/admin/checkout" ? next : "/admin/login", origin);
  failure.searchParams.set("reason", "google-sign-in-failed");
  const supabase = await getServerSupabase();
  if (!supabase) return NextResponse.redirect(failure);

  try {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callback.toString(), skipBrowserRedirect: true },
    });
    if (!error && data.url) return NextResponse.redirect(data.url);
  } catch {
    // The visitor can restart sign-in without losing the browser draft.
  }

  return NextResponse.redirect(failure);
}
