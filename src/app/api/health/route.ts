import { NextResponse } from "next/server";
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
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const endpoint = new URL("/rest/v1/stores", process.env.NEXT_PUBLIC_SUPABASE_URL!);
    endpoint.searchParams.set("select", "id");
    endpoint.searchParams.set("slug", "eq.catalove");
    endpoint.searchParams.set("status", "eq.published");
    endpoint.searchParams.set("limit", "1");

    const response = await fetch(endpoint, {
      headers: {
        apikey: serviceKey,
        authorization: `Bearer ${serviceKey}`,
        accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) {
      console.error("Catalove health check: store query failed", `http-${response.status}`);
      return unavailable();
    }

    const data: unknown = await response.json();
    if (!Array.isArray(data) || data.length === 0) {
      console.error("Catalove health check: published showcase missing");
      return unavailable();
    }

    return NextResponse.json(
      { status: "ok" },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    const details = error instanceof Error ? error as Error & { cause?: unknown } : null;
    const cause = details?.cause && typeof details.cause === "object"
      ? details.cause as { code?: unknown; message?: unknown }
      : null;
    console.error(
      "Catalove health check: Supabase request failed",
      typeof cause?.code === "string" ? cause.code : "unknown",
      details?.name || "unknown",
      typeof cause?.message === "string" ? cause.message.replace(/[\r\n\t]/g, " ").slice(0, 120) : "no-cause-message"
    );
    return unavailable();
  }
}
