"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { authService } from "@/lib/services/auth-service";
import { TURNSTILE_CAPTCHA_ENABLED, TurnstileField } from "@/components/auth/TurnstileField";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaRevision, setCaptchaRevision] = useState(0);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (TURNSTILE_CAPTCHA_ENABLED && !captchaToken) {
      setError("Selesaikan verifikasi keamanan sebelum meminta tautan.");
      return;
    }

    setLoading(true);
    try {
      const result = await authService.requestPasswordReset(email, captchaToken || undefined);
      if (result.success) setSent(true);
      else setError(result.error || "Permintaan belum berhasil. Coba lagi sebentar.");
    } catch {
      setError("Permintaan belum berhasil karena koneksi. Coba lagi sebentar.");
    } finally {
      setLoading(false);
      setCaptchaToken("");
      setCaptchaRevision((revision) => revision + 1);
    }
  }

  return (
    <main id="main-content" className="min-h-screen flex items-center justify-center bg-vanilla-100 p-4 dark:bg-[#1A1412]">
      <section className="w-full max-w-md space-y-6 rounded-3xl border border-caramel-200/80 bg-white p-6 shadow-card dark:border-white/10 dark:bg-[#211B19] sm:p-8">
        <div className="space-y-2 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-butter-600 bg-butter-500 text-caramel-800"><Mail className="h-6 w-6" /></div>
          <h1 className="font-serif text-2xl font-bold text-cocoa-950 dark:text-white">Pulihkan kata sandi</h1>
          <p className="text-sm text-cocoa-600 dark:text-stone-300">Masukkan email pengelola. Kalau akun terdaftar, kami kirim tautan pemulihan.</p>
        </div>

        {sent ? (
          <p role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-relaxed text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-100">
            Jika email tersebut terdaftar, tautan pemulihan sudah dikirim. Periksa kotak masuk dan folder spam. Tautan kedaluwarsa? Minta tautan baru dari halaman ini.
          </p>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="recovery-email" className="text-xs font-bold uppercase tracking-wider text-cocoa-800 dark:text-stone-200">Email pengelola</label>
              <input id="recovery-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-2xl border border-caramel-300 bg-vanilla-50 px-4 py-3 text-sm text-cocoa-900 focus:border-caramel-600 focus:outline-none dark:border-white/10 dark:bg-stone-900 dark:text-white" />
            </div>
            {TURNSTILE_CAPTCHA_ENABLED && <TurnstileField key={captchaRevision} onTokenChange={setCaptchaToken} />}
            {error && <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-200">{error}</p>}
            <Button type="submit" isLoading={loading} className="w-full py-3.5">Kirim tautan pemulihan</Button>
          </form>
        )}

        <Link href="/admin/login" className="inline-flex items-center gap-2 text-sm font-semibold text-caramel-800 underline underline-offset-4 dark:text-amber-200"><ArrowLeft className="h-4 w-4" />Kembali ke login</Link>
      </section>
    </main>
  );
}
