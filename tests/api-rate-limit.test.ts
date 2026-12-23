import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { getApiRateLimitPolicy } from "../src/lib/security/api-rate-limit";
import { middleware } from "../src/middleware";

const migration = readFileSync(join(process.cwd(), "supabase/migrations/202612290001_api_rate_limits.sql"), "utf8");
const middlewareSource = readFileSync(join(process.cwd(), "src/middleware.ts"), "utf8");
assert.match(middlewareSource, /matcher:\s*\[\s*"\/api\/:path\*"/);
assert.match(migration, /enable row level security/i);
assert.match(migration, /revoke all on table public\.api_rate_limit_windows from public, anon, authenticated/i);
assert.match(migration, /security definer[\s\S]*set search_path = pg_catalog, public/i);
assert.match(migration, /where existing\.hits < p_limit/i);
assert.match(migration, /grant execute on function public\.catalove_consume_api_rate_limit[\s\S]*to service_role/i);
assert.match(migration, /expires_at < v_now/);

assert.deepEqual(getApiRateLimitPolicy("POST", "/api/ai/organize"), {
  bucket: "post:api:ai",
  limit: 5,
  windowSeconds: 60,
});
assert.equal(getApiRateLimitPolicy("POST", "/api/upload").limit, 8);
assert.equal(getApiRateLimitPolicy("GET", "/api/auth/google/callback").limit, 12);
assert.equal(
  getApiRateLimitPolicy("GET", "/api/catalog-image/store-a/photo-a").bucket,
  getApiRateLimitPolicy("GET", "/api/catalog-image/store-b/photo-b").bucket,
  "dynamic image path values must not create new rate-limit buckets",
);
assert.equal(
  getApiRateLimitPolicy("GET", "/api/auth/unrecognized").bucket,
  getApiRateLimitPolicy("GET", "/api/random/unrecognized").bucket,
  "unknown API routes share a bounded bucket",
);

const envKeys = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "NEXT_PUBLIC_CATALOVE_SUPABASE_PROJECT_REF",
  "SUPABASE_SERVICE_ROLE_KEY",
  "VERCEL",
] as const;
const previousEnv = new Map(envKeys.map((key) => [key, process.env[key]]));
const originalFetch = globalThis.fetch;

async function main() {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://catalove-test.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "catalove-test-anon-key-not-a-secret";
  process.env.NEXT_PUBLIC_CATALOVE_SUPABASE_PROJECT_REF = "catalove-test";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "catalove-test-service-role-key-not-a-secret";
  process.env.VERCEL = "1";

  let rpcBody: Record<string, unknown> | undefined;
  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    rpcBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
    return Response.json([{ allowed: true, remaining: 4, reset_at: new Date(Date.now() + 60_000).toISOString() }]);
  }) as typeof fetch;

  const allowed = await middleware(new NextRequest("https://catalove.test/api/ai/organize", {
    method: "POST",
    headers: { "x-real-ip": "203.0.113.9" },
  }));
  assert.equal(allowed.headers.get("x-middleware-next"), "1");
  assert.equal(rpcBody?.p_bucket, "post:api:ai");
  assert.equal(rpcBody?.p_limit, 5);
  assert.match(String(rpcBody?.p_subject_hash), /^[0-9a-f]{64}$/);
  assert.notEqual(rpcBody?.p_subject_hash, "203.0.113.9");

  globalThis.fetch = (async () => Response.json([
    { allowed: false, remaining: 0, reset_at: new Date(Date.now() + 20_000).toISOString() },
  ])) as typeof fetch;
  const limited = await middleware(new NextRequest("https://catalove.test/api/ai/organize", {
    method: "POST",
    headers: { "x-real-ip": "203.0.113.9" },
  }));
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get("retry-after")) > 0);
  assert.equal(limited.headers.get("x-ratelimit-limit"), "5");

  globalThis.fetch = (async () => { throw new Error("database unavailable"); }) as typeof fetch;
  const unavailable = await middleware(new NextRequest("https://catalove.test/api/products", { method: "GET" }));
  assert.equal(unavailable.status, 503, "a failed shared limiter denies the API request");
  assert.doesNotMatch(await unavailable.text(), /database|service.role|secret/i);

  const keys = new Map(envKeys.map((key) => [key, process.env[key]]));
  for (const key of envKeys) delete process.env[key];
  const missingConfig = await middleware(new NextRequest("https://catalove.test/api/products", { method: "GET" }));
  assert.equal(missingConfig.status, 503);
  for (const key of envKeys) {
    const value = keys.get(key);
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }

  console.log("✅ API rate limits are shared, bounded, private, and fail closed");
}

void main().finally(() => {
  globalThis.fetch = originalFetch;
  for (const key of envKeys) {
    const value = previousEnv.get(key);
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});
