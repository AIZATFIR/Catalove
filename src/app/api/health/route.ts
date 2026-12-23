import { NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

function unavailable() {
  return NextResponse.json(
    { status: "unavailable" },
    { status: 503, headers: { "Cache-Control": "no-store" } }
  );
}

export async function GET() {
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error("Catalove health check: Supabase environment unavailable");
    return unavailable();
  }

  try {
    const admin = await getAdminSupabase();
    if (!admin) {
      console.error("Catalove health check: service client unavailable");
      return unavailable();
    }

    const { data, error } = await admin
      .from("stores")
      .select("id")
      .eq("slug", "catalove")
      .eq("status", "published")
      .maybeSingle();

    if (error) {
      console.error("Catalove health check: store query failed", error.code || "unknown");
      return unavailable();
    }
    if (!data) {
      console.error("Catalove health check: published showcase missing");
      return unavailable();
    }

    return NextResponse.json(
      { status: "ok" },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error(
      "Catalove health check: unexpected failure",
      error instanceof Error ? error.name : "unknown"
    );
    return unavailable();
  }
}
