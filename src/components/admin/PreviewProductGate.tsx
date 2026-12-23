import Link from "next/link";
import { ArrowLeft, LockKeyhole } from "lucide-react";

export function PreviewProductGate({ proCheckoutAvailable }: { proCheckoutAvailable: boolean }) {
  return (
    <main id="main-content" className="admin-editorial min-h-screen px-5 py-8 sm:py-12">
      <section className="mx-auto max-w-xl">
        <Link
          href="/canvas"
          className="touch-target mb-6 inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-cocoa-700 hover:bg-vanilla-200 dark:text-stone-100 dark:hover:bg-white/10"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke contoh
        </Link>

        <div className="rounded-3xl border border-caramel-200/80 bg-white p-6 shadow-soft dark:border-white/10 dark:bg-[#211B19] sm:p-8">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-vanilla-100 text-caramel-700 dark:bg-white/10 dark:text-amber-300">
            <LockKeyhole className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-cocoa-950 dark:text-white sm:text-3xl">
            Produk sendiri memerlukan Pro
          </h1>
          <p className="mt-3 text-sm leading-6 text-cocoa-700 dark:text-stone-300">
            Preview gratis memakai katalog contoh. Kamu bisa mencoba tampilan dan alur pembeli, tetapi belum bisa menambah atau mengedit produk usaha sendiri.
          </p>
          {!proCheckoutAvailable && (
            <p className="mt-3 text-sm font-medium text-cocoa-900 dark:text-stone-100">
              Pro belum tersedia untuk dibeli di preview ini.
            </p>
          )}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/canvas"
              className="touch-target inline-flex min-h-12 items-center justify-center rounded-xl bg-caramel-700 px-5 py-3 text-sm font-semibold text-white hover:bg-caramel-800"
            >
              Coba katalog contoh
            </Link>
            <Link
              href="/admin/checkout"
              className="touch-target inline-flex min-h-12 items-center justify-center rounded-xl border border-caramel-300 px-5 py-3 text-sm font-semibold text-cocoa-800 hover:bg-vanilla-100 dark:border-white/15 dark:text-stone-100 dark:hover:bg-white/10"
            >
              Info Pro
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
