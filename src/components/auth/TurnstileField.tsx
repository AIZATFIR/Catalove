"use client";

import { Turnstile } from "@marsidev/react-turnstile";
import { TURNSTILE_CAPTCHA_ENABLED } from "@/lib/auth/signup-policy";
export { TURNSTILE_CAPTCHA_ENABLED } from "@/lib/auth/signup-policy";

interface TurnstileFieldProps {
  onTokenChange: (token: string) => void;
}

export function TurnstileField({ onTokenChange }: TurnstileFieldProps) {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
  if (!siteKey) return null;

  return (
    <div className="space-y-2" aria-label="Verifikasi keamanan">
      <p className="text-xs text-cocoa-600 dark:text-stone-300">
        Verifikasi keamanan untuk melindungi akun dari pendaftaran otomatis.
      </p>
      <Turnstile
        siteKey={siteKey}
        options={{ language: "id", theme: "auto", size: "flexible", action: "auth" }}
        onSuccess={onTokenChange}
        onExpire={() => onTokenChange("")}
        onError={() => onTokenChange("")}
      />
    </div>
  );
}
