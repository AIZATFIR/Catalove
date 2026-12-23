export interface ApiRateLimitPolicy {
  bucket: string;
  limit: number;
  windowSeconds: number;
}

function normalizedApiBucket(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments[0] !== "api") return "api:unknown";

  const root = segments[1] || "unknown";
  const fixedRoutes = new Set([
    "/api/auth/google",
    "/api/auth/google/callback",
    "/api/auth/session",
    "/api/billing/cleanup",
    "/api/billing/invoices",
    "/api/billing/midtrans/notification",
    "/api/billing/reconcile",
    "/api/orders/cart-whatsapp",
  ]);
  if (fixedRoutes.has(pathname)) return pathname.slice(1).replaceAll("/", ":");
  if (root === "catalog-image") return "api:catalog-image";
  const knownRoots = new Set([
    "ai",
    "availability",
    "categories",
    "health",
    "orders",
    "products",
    "settings",
    "stores",
    "upload",
  ]);
  return `api:${knownRoots.has(root) ? root : "unknown"}`;
}

export function getApiRateLimitPolicy(method: string, pathname: string): ApiRateLimitPolicy {
  const normalizedMethod = method.toUpperCase();
  const bucket = `${normalizedMethod.toLowerCase()}:${normalizedApiBucket(pathname)}`;

  if (pathname === "/api/ai/organize") return { bucket, limit: 5, windowSeconds: 60 };
  if (pathname === "/api/ai/recommend") return { bucket, limit: 12, windowSeconds: 60 };
  if (pathname === "/api/upload") return { bucket, limit: normalizedMethod === "POST" ? 8 : 20, windowSeconds: 60 };
  if (pathname === "/api/auth/google" || pathname === "/api/auth/google/callback") {
    return { bucket, limit: 12, windowSeconds: 60 };
  }
  if (pathname === "/api/auth/session") return { bucket, limit: 30, windowSeconds: 60 };
  if (pathname === "/api/billing/midtrans/notification") return { bucket, limit: 120, windowSeconds: 60 };
  if (pathname === "/api/billing/reconcile" || pathname === "/api/billing/cleanup") {
    return { bucket, limit: 6, windowSeconds: 60 };
  }

  if (normalizedMethod === "GET" || normalizedMethod === "HEAD") {
    return { bucket, limit: 120, windowSeconds: 60 };
  }
  if (normalizedMethod === "POST") return { bucket, limit: 30, windowSeconds: 60 };
  return { bucket, limit: 20, windowSeconds: 60 };
}
