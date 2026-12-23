import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Kebijakan Privasi dan Pengelolaan Data Catalove",
  description: "Pelajari data yang diproses Catalove untuk katalog dan pesanan, cara penyimpanannya, penyedia layanan yang digunakan, serta cara mengajukan permintaan privasi.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <main id="main-content" className="mx-auto min-h-screen max-w-3xl px-5 py-16 text-stone-800 dark:text-stone-100 sm:py-24">
      <Link href="/" className="text-sm font-semibold text-[var(--storefront-accent)]">← Kembali ke Catalove</Link>
      <p className="mt-10 text-xs font-bold uppercase tracking-[0.18em] text-stone-500">Privasi</p>
      <h1 className="mt-3 font-serif text-4xl font-semibold sm:text-5xl">Kebijakan Privasi</h1>
      <p className="mt-4 text-sm text-stone-500">Terakhir diperbarui: 23 Desember 2026</p>

      <aside className="mt-8 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm leading-6 text-amber-950 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-100">
        <h2 className="font-bold">Preview Catalove</h2>
        <p className="mt-1">Catalove masih preview. Deployment Vercel yang tersedia saat ini belum memiliki koneksi database atau autentikasi penjual; jangan gunakan untuk pesanan atau data pelanggan sungguhan. Perubahan di editor contoh tersimpan di browser dan perangkat ini saja. Catalove tidak memiliki salinan pemulihan untuk draft lokal. Menghapus data situs browser dapat menghapus draft.</p>
      </aside>

      <div className="mt-10 space-y-8 text-sm leading-7 text-stone-700 dark:text-stone-300">
        <section>
          <h2 className="font-bold text-stone-900 dark:text-white">Data yang digunakan</h2>
          <p>Preview saat ini tidak membuka pendaftaran penjual dan tidak menyimpan katalog ke database Catalove. Draft editor contoh dapat berisi tema, urutan bagian, produk demo, dan perubahan produk yang kamu buat; data itu disimpan lokal oleh browser ini. Jangan masukkan kontak, alamat, atau catatan pelanggan. Jika fitur akun dan katalog terbit dibuka kelak, data yang diminta, penyimpanan, akses, dan batas layanan akan dijelaskan kembali sebelum kamu menggunakannya.</p>
        </section>
        <section>
          <h2 className="font-bold text-stone-900 dark:text-white">Pengelolaan data pesanan</h2>
          <p>Preview ini bukan kanal penerimaan pesanan pelanggan dan tidak menyimpan pesanan toko di database Catalove. Tautan WhatsApp, bila dipakai, berpindah ke WhatsApp; pesan baru terkirim hanya jika pengunjung menekan tombol kirim di WhatsApp. Jangan gunakan contoh untuk transaksi sungguhan.</p>
        </section>
        <section>
          <h2 className="font-bold text-stone-900 dark:text-white">Penyedia layanan</h2>
          <p>Situs preview di-host di Vercel. Koneksi Supabase untuk akun, database, dan media belum dikonfigurasi pada deployment ini. Verifikasi Cloudflare Turnstile belum diaktifkan; jika nanti diaktifkan pada formulir akun, penyedia tersebut memproses token verifikasi browser. Saat membuka tautan WhatsApp, kamu berpindah ke layanan WhatsApp dan tunduk pada kebijakan layanan tersebut. Sebelum akun atau katalog produksi dibuka, Catalove akan memperbarui informasi penyedia, data yang diproses, lokasi pemrosesan, dan ketentuan layanan.</p>
        </section>
        <section>
          <h2 className="font-bold text-stone-900 dark:text-white">Saran AI dari foto</h2>
          <p>Jika fitur ini diaktifkan, foto produk yang dipilih dan nama kategori toko dikirim ke Google Gemini hanya setelah pengelola menekan tombol saran AI. Data pesanan dan pembeli tidak dikirim. Jangan gunakan foto pelanggan atau dokumen sensitif. Kebijakan Google membedakan penggunaan API Free dan Paid: konten pada Free dapat digunakan untuk peningkatan produk, sedangkan Paid menyatakan konten tidak digunakan untuk itu. Catalove menjaga fitur ini nonaktif sampai paket Paid, ketentuan data, dan anggaran penggunaan diverifikasi. <a className="font-semibold text-[var(--storefront-accent)] underline" href="https://ai.google.dev/gemini-api/docs/pricing">Lihat ketentuan penggunaan data Gemini</a>.</p>
        </section>
        <section>
          <h2 className="font-bold text-stone-900 dark:text-white">Penyimpanan dan permintaan data</h2>
          <p>Draft lokal bertahan sampai dihapus oleh pengguna atau data situs browser dibersihkan; Catalove tidak dapat memulihkannya dari server. Fitur akun dan permintaan akses atau penghapusan data akun belum tersedia. Preferensi serta katalog demo dapat dihapus dengan membersihkan data situs pada browser ini.</p>
        </section>
        <section>
          <h2 className="font-bold text-stone-900 dark:text-white">Pembayaran</h2>
          <p>Belum ada checkout atau pembayaran Catalove di website. Pro direncanakan Rp47.000 per bulan untuk produk nyata dan publikasi katalog, tetapi pembelian belum tersedia. Jangan mengirim pembayaran sebelum Catalove menyediakan alur resmi yang menampilkan harga, periode, syarat layanan, dan konfirmasi pembayaran. Pembayaran untuk produk penjual tidak diproses oleh preview Catalove.</p>
        </section>
        <section>
          <h2 className="font-bold text-stone-900 dark:text-white">Hubungi kami</h2>
          <p>Untuk pertanyaan privasi atau permintaan terkait data, hubungi pengelola melalui halaman <Link className="font-semibold text-[var(--storefront-accent)] underline" href="/contact">Kontak</Link>.</p>
        </section>
      </div>
    </main>
  );
}
