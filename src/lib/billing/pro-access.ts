import "server-only";
import { getAdminSupabase } from "@/lib/supabase/server";

import { getMidtransConfig } from "./midtrans";

export const PRO_MONTHLY_PRICE_IDR = 47_000;

export async function readProAccessForUser(userId: string, provider = getMidtransConfig()?.provider ?? "midtrans") {
  const admin = await getAdminSupabase();
  if (!admin) return { status: "unavailable" } as const;

  const now = new Date().toISOString();
  const { data, error } = await admin
    .from("pro_access_periods")
    .select("ends_at,pro_invoices!inner(provider)")
    .eq("pro_invoices.provider", provider)
    .eq("user_id", userId)
    .gt("ends_at", now)
    .order("ends_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) return { status: "unavailable" } as const;
  if (!data) return { status: "inactive" } as const;
  return { status: "active", endsAt: data.ends_at as string } as const;
}
