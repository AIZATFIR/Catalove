"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { authService } from "@/lib/services/auth-service";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password.length < 10) {
      setError("Kata sandi minimal 10 karakter.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Ulangi kata sandi yang sama.");
      return;
    }

    setLoading(true);
    try {
      const result = await authService.updatePassword(password);
      if (!result.success) {
        setError("Tautan pemulihan tidak berlaku atau sudah kedaluwarsa. Minta tautan baru.");
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Kata sandi belum berhasil diubah. Minta tautan baru lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main id="main-content" className="min-h-screen flex items-center justify-center bg-vanilla-100 p-4 dark:bg-[#1A1412]">
      <section className="w-full max-w-md space-y-6 rounded-3xl border border-caramel-200/80 bg-white p-6 shadow-card dark:border-white/10 dark:bg-[#211B19] sm:p-8">
        <div className="space-y-2 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-butter-600 bg-butter-500 text-caramel-800"><Lock className="h-6 w-6" /></div>
          <h1 className="font-serif text-2xl font-bold text-cocoa-950 dark:text-white">Buat kata sandi baru</h1>
          <p className="text-sm text-cocoa-600 dark:text-stone-300">Pilih kata sandi minimal 10 karakter untuk akun pengelola.</p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="new-password" className="text-xs font-bold uppercase tracking-wider text-cocoa-800 dark:text-stone-200">Kata sandi baru</label>
            <input id="new-password" type="password" autoComplete="new-password" required minLength={10} value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-2xl border border-caramel-300 bg-vanilla-50 px-4 py-3 text-sm text-cocoa-900 focus:border-caramel-600 focus:outline-none dark:border-white/10 dark:bg-stone-900 dark:text-white" />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="confirm-password" className="text-xs font-bold uppercase tracking-wider text-cocoa-800 dark:text-stone-200">Ulangi kata sandi</label>
            <input id="confirm-password" type="password" autoComplete="new-password" required minLength={10} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="w-full rounded-2xl border border-caramel-300 bg-vanilla-50 px-4 py-3 text-sm text-cocoa-900 focus:border-caramel-600 focus:outline-none dark:border-white/10 dark:bg-stone-900 dark:text-white" />
          </div>
          {error && <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-200">{error}</p>}
          <Button type="submit" isLoading={loading} className="w-full py-3.5">Simpan kata sandi baru</Button>
        </form>

        <Link href="/admin/forgot-password" className="inline-flex items-center gap-2 text-sm font-semibold text-caramel-800 underline underline-offset-4 dark:text-amber-200"><ArrowLeft className="h-4 w-4" />Minta tautan pemulihan baru</Link>
      </section>
    </main>
  );
}
