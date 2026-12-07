"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { getBrowserSupabase } from "@/lib/supabase/client";

function RecoveryConfirmation() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tokenHash = searchParams.get("token_hash");
  const recoveryType = searchParams.get("type");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function continueRecovery() {
    setError("");
    if (!tokenHash || recoveryType !== "recovery") {
      setError("Tautan pemulihan tidak lengkap. Minta tautan baru dari halaman lupa kata sandi.");
      return;
    }
    const supabase = getBrowserSupabase();
    if (!supabase) {
      setError("Koneksi autentikasi belum tersedia. Coba lagi nanti.");
      return;
    }

    setLoading(true);
    try {
      const { error: verificationError } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: "recovery",
      });
      if (verificationError) {
        setError("Tautan tidak berlaku atau sudah kedaluwarsa. Minta tautan pemulihan baru.");
        return;
      }
      router.replace("/admin/reset-password");
    } catch {
      setError("Verifikasi belum berhasil. Periksa koneksi atau minta tautan baru.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main id="main-content" className="min-h-screen flex items-center justify-center bg-vanilla-100 p-4 dark:bg-[#1A1412]">
      <section className="w-full max-w-md space-y-6 rounded-3xl border border-caramel-200/80 bg-white p-6 text-center shadow-card dark:border-white/10 dark:bg-[#211B19] sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-butter-600 bg-butter-500 text-caramel-800"><ShieldCheck className="h-6 w-6" /></div>
        <div className="space-y-2">
          <h1 className="font-serif text-2xl font-bold text-cocoa-950 dark:text-white">Lanjutkan pemulihan akun</h1>
          <p className="text-sm leading-relaxed text-cocoa-600 dark:text-stone-300">Tekan tombol untuk memverifikasi tautan ini dan membuat kata sandi baru. Tautan hanya digunakan setelah kamu menekan tombol.</p>
        </div>
        {error && <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-left text-xs text-rose-800 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-200">{error}</p>}
        <Button type="button" onClick={continueRecovery} isLoading={loading} className="w-full py-3.5">
          Verifikasi dan lanjut <ArrowRight className="h-4 w-4" />
        </Button>
        <Link href="/admin/forgot-password" className="inline-block text-sm font-semibold text-caramel-800 underline underline-offset-4 dark:text-amber-200">Minta tautan baru</Link>
      </section>
    </main>
  );
}

export default function RecoveryPage() {
  return <Suspense fallback={<main className="flex min-h-screen items-center justify-center text-sm text-cocoa-600">Memuat verifikasi…</main>}><RecoveryConfirmation /></Suspense>;
}
