"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Store } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { authService } from "@/lib/services/auth-service";
import { TurnstileField } from "@/components/auth/TurnstileField";
import { PUBLIC_SIGNUP_ENABLED, TURNSTILE_CAPTCHA_ENABLED } from "@/lib/auth/signup-policy";
import { isSupabaseConfigured } from "@/lib/supabase/env";

function makeSlug(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50);
}

export default function RegisterStorePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaRevision, setCaptchaRevision] = useState(0);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (TURNSTILE_CAPTCHA_ENABLED && !captchaToken) {
      setError("Selesaikan verifikasi keamanan sebelum membuat akun.");
      return;
    }
    setLoading(true);
    let result: Awaited<ReturnType<typeof authService.register>>;
    try {
      result = await authService.register({ name, slug, whatsapp, email, password, captchaToken: captchaToken || undefined });
    } catch {
      setError("Pendaftaran gagal karena koneksi. Coba lagi sebentar.");
      setLoading(false);
      setCaptchaToken("");
      setCaptchaRevision((revision) => revision + 1);
      return;
    }
    setLoading(false);
    setCaptchaToken("");
    setCaptchaRevision((revision) => revision + 1);
    if (!result.success) {
      setError(result.error || "Katalog belum berhasil dibuat.");
      return;
    }
    if (result.confirmationRequired) {
      setConfirmationSent(true);
      return;
    }
    router.push("/admin");
    router.refresh();
  }

  return (
    <main id="main-content" className="min-h-screen flex flex-col items-center justify-center gap-5 p-4 bg-vanilla-100 dark:bg-[#1A1412]">
      <section className="w-full max-w-lg rounded-3xl bg-white border border-caramel-200/80 shadow-card p-6 sm:p-9 space-y-6 dark:border-white/10 dark:bg-[#211B19]">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-full bg-butter-500 border border-butter-600 flex items-center justify-center text-cocoa-900 mx-auto shadow-soft">
            <Store className="w-7 h-7 text-caramel-800" />
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-cocoa-950 dark:text-white">Coba bikin katalog</h1>
          <p className="text-sm text-cocoa-600 dark:text-stone-300">Mulai tanpa akun dengan produk contoh. Draft tersimpan di browser ini.</p>
        </div>

        {!PUBLIC_SIGNUP_ENABLED ? (
          <div role="status" className="rounded-2xl border border-caramel-200 bg-vanilla-50 p-4 text-sm text-cocoa-800 dark:border-white/10 dark:bg-stone-900 dark:text-stone-200">
            Katalog publik dan pembayaran Pro Rp47.000 per bulan belum dibuka.
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <Link href="/canvas" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-caramel-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-caramel-800">
                Coba editor katalog <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/catalog" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-caramel-300 bg-white px-5 py-3 text-sm font-semibold text-cocoa-900 transition-colors hover:border-caramel-600 dark:border-white/15 dark:bg-stone-800 dark:text-white">
                Lihat contoh katalog
              </Link>
            </div>
          </div>
        ) : confirmationSent ? (
          <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-100">
            Akun sudah dibuat. Buka tautan verifikasi yang dikirim ke emailmu, lalu masuk untuk melanjutkan pengaturan katalog.
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="store-name" className="text-xs font-bold uppercase tracking-wider text-cocoa-800 dark:text-stone-200">Nama toko atau brand</label>
              <input id="store-name" value={name} onChange={(event) => {
                setName(event.target.value);
                if (!slugEdited) setSlug(makeSlug(event.target.value));
              }} required minLength={2} maxLength={60} autoComplete="organization" className="w-full rounded-2xl border border-caramel-300 bg-vanilla-50 px-4 py-3 text-sm text-cocoa-900 focus:outline-none focus:border-caramel-600 dark:bg-stone-900 dark:border-white/10 dark:text-white" />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="store-slug" className="text-xs font-bold uppercase tracking-wider text-cocoa-800 dark:text-stone-200">Alamat katalog</label>
              <div className="flex items-center rounded-2xl border border-caramel-300 bg-vanilla-50 px-4 dark:bg-stone-900 dark:border-white/10">
                <span className="text-sm text-cocoa-500">Alamat: /s/</span>
                <input id="store-slug" value={slug} onChange={(event) => {
                  setSlugEdited(true);
                  setSlug(makeSlug(event.target.value));
                }} required minLength={1} maxLength={50} autoCapitalize="none" autoComplete="off" className="min-w-0 flex-1 bg-transparent px-1 py-3 text-sm text-cocoa-900 focus:outline-none dark:text-white" />
              </div>
              <p className="text-[11px] text-cocoa-500 dark:text-stone-400">Pakai huruf kecil, angka, atau tanda hubung. Alamat katalog tidak bisa diganti setelah dibuat.</p>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="store-whatsapp" className="text-xs font-bold uppercase tracking-wider text-cocoa-800 dark:text-stone-200">WhatsApp toko</label>
              <input id="store-whatsapp" type="tel" inputMode="tel" value={whatsapp} onChange={(event) => setWhatsapp(event.target.value)} required minLength={10} maxLength={24} autoComplete="tel" placeholder="08… atau +62…" className="w-full rounded-2xl border border-caramel-300 bg-vanilla-50 px-4 py-3 text-sm text-cocoa-900 focus:outline-none focus:border-caramel-600 dark:bg-stone-900 dark:border-white/10 dark:text-white" />
              <p className="text-[11px] text-cocoa-500 dark:text-stone-400">Dipakai untuk tombol pesan dan perlu diisi sebelum katalog diterbitkan.</p>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="store-email" className="text-xs font-bold uppercase tracking-wider text-cocoa-800 dark:text-stone-200">Email pengelola</label>
              <input id="store-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" className="w-full rounded-2xl border border-caramel-300 bg-vanilla-50 px-4 py-3 text-sm text-cocoa-900 focus:outline-none focus:border-caramel-600 dark:bg-stone-900 dark:border-white/10 dark:text-white" />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="store-password" className="text-xs font-bold uppercase tracking-wider text-cocoa-800 dark:text-stone-200">Kata sandi</label>
              <input id="store-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={10} autoComplete="new-password" className="w-full rounded-2xl border border-caramel-300 bg-vanilla-50 px-4 py-3 text-sm text-cocoa-900 focus:outline-none focus:border-caramel-600 dark:bg-stone-900 dark:border-white/10 dark:text-white" />
              <p className="text-[11px] text-cocoa-500 dark:text-stone-400">Minimal 10 karakter. Kami akan meminta verifikasi email sebelum katalog dibuat.</p>
            </div>
            {TURNSTILE_CAPTCHA_ENABLED && (
              <TurnstileField key={captchaRevision} onTokenChange={setCaptchaToken} />
            )}
            <p className="text-[11px] leading-relaxed text-cocoa-500 dark:text-stone-400">
              Saat ini belum ada akun penjual, checkout, atau tagihan di website. Pro direncanakan Rp47.000 per bulan; pembelian baru dibuka setelah login, verifikasi pembayaran, database, dan aturan layanan siap. Baca <Link href="/privacy" className="font-semibold underline underline-offset-2">Kebijakan Privasi</Link>.
            </p>
            {error && <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-200">{error}</p>}
            <Button type="submit" isLoading={loading} className="w-full py-3.5 gap-2 text-sm shadow-warm">
              Buat akun dan katalog <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        )}

        {isSupabaseConfigured() && (
          <p className="text-center text-xs text-cocoa-500 dark:text-stone-400">
            Sudah punya akun? <Link href="/admin/login" className="font-semibold text-caramel-800 underline underline-offset-4 dark:text-amber-200">Masuk</Link>
          </p>
        )}
      </section>
      <Link href="/" className="text-xs font-semibold text-caramel-800 underline underline-offset-4 dark:text-amber-200">Kembali ke Catalove</Link>
    </main>
  );
}
