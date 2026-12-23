import { getSafeAdminRedirectPath } from "@/lib/utils/safe-admin-redirect";

export function getGoogleOAuthOrigin(): string | null {
  if (process.env.CATALOVE_GOOGLE_OAUTH_ENABLED !== "true") return null;
  try {
    const url = new URL(process.env.CATALOVE_AUTH_ORIGIN ?? "");
    const local = process.env.NODE_ENV !== "production" && url.hostname === "localhost";
    return (url.protocol === "https:" || (local && url.protocol === "http:")) &&
      !url.username && !url.password
      ? url.origin
      : null;
  } catch {
    return null;
  }
}

export function getGoogleOAuthDestination(next: string | null): string {
  const path = getSafeAdminRedirectPath(next);
  return path.split(/[?#]/)[0] === "/admin/checkout" ? "/admin/checkout" : path;
}
