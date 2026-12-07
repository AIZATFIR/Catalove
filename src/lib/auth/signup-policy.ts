export function isPublicSignupEnabled(
  siteKey: string | undefined = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  signupEnabled: string | undefined = process.env.NEXT_PUBLIC_CATALOVE_SIGNUP_ENABLED
) {
  return signupEnabled === "true" && Boolean(siteKey?.trim());
}

export const TURNSTILE_CAPTCHA_ENABLED = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim());
export const PUBLIC_SIGNUP_ENABLED = isPublicSignupEnabled();
