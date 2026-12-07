import { getBrowserSupabase } from "@/lib/supabase/client";

type RpcResult = { data: unknown; error: unknown };
type RpcClient = { rpc: (functionName: string) => PromiseLike<RpcResult> };

export async function isPublicOrderIntakeEnabled(client: RpcClient | null = getBrowserSupabase()) {
  if (!client) return false;
  try {
    const { data, error } = await client.rpc("public_order_intake_enabled");
    return !error && data === true;
  } catch {
    return false;
  }
}
