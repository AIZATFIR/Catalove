import { NextRequest, NextResponse } from "next/server";
import { getGoogleOAuthDestination, getGoogleOAuthOrigin } from "@/lib/auth/google-oauth";
import { getServerSupabase } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const origin = getGoogleOAuthOrigin();
  if (!origin || request.nextUrl.origin !== origin) {
    return NextResponse.json({ error: "Login Google tidak tersedia di alamat ini." }, { status: 404 });
  }

  const next = getGoogleOAuthDestination(request.nextUrl.searchParams.get("next"));
  const failure = new URL(next === "/admin/checkout" ? next : "/admin/login", origin);
  failure.searchParams.set("reason", "google-sign-in-failed");
  const code = request.nextUrl.searchParams.get("code");
  const supabase = code ? await getServerSupabase() : null;
  if (!supabase || !code) return NextResponse.redirect(failure);

  try {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, origin));
  } catch {
    // Do not include callback codes or provider error details in redirects.
  }

  return NextResponse.redirect(failure);
}
