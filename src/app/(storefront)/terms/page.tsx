import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Ketentuan Penggunaan Preview Catalove",
  description: "Status preview, batas demo, dan alur penawaran layanan Catalove.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <main id="main-content" className="mx-auto min-h-screen max-w-3xl px-5 py-16 text-stone-800 dark:text-stone-100 sm:py-24">
      <Link href="/" className="text-sm font-semibold text-[var(--storefront-accent)]">← Kembali ke Catalove</Link>
      <p className="mt-10 text-xs font-bold uppercase tracking-[0.18em] text-stone-500">Untuk preview</p>
      <h1 className="mt-3 font-serif text-4xl font-semibold sm:text-5xl">Ketentuan Penggunaan Catalove</h1>
      <p className="mt-4 text-sm text-stone-500">Terakhir diperbarui: 23 Desember 2026</p>

      <aside className="mt-8 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm leading-6 text-amber-950 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-100">
        <h2 className="font-bold">Catalove masih dalam preview</h2>
        <p className="mt-1">Demo ini bukan layanan produksi. Draft hanya tersimpan di browser ini; tidak ada akun penjual, katalog publik, pesanan pelanggan, atau pembayaran Pro yang tersedia. Jangan masukkan data pembeli sungguhan atau gunakan demo untuk transaksi.</p>
      </aside>

      <div className="mt-10 space-y-8 text-sm leading-7 text-stone-700 dark:text-stone-300">
        <section>
          <h2 className="font-bold text-stone-900 dark:text-white">1. Ruang lingkup preview</h2>
          <p>Catalove sedang mengembangkan katalog digital untuk membantu pemilik usaha menampilkan produk dan mengarahkan pembeli ke WhatsApp atau alur checkout milik penjual. Preview editor dapat dicoba tanpa akun memakai data contoh. Perubahan tersimpan hanya di browser dan perangkat ini, tanpa backup dari Catalove. Produk nyata dan katalog yang bisa dibagikan direncanakan memerlukan Pro aktif. Fitur tersebut belum dibuka.</p>
        </section>
        <section>
          <h2 className="font-bold text-stone-900 dark:text-white">2. Data dan konten yang boleh digunakan</h2>
          <p>Gunakan data contoh saat mencoba preview. Jangan masukkan nomor telepon, alamat, instruksi pembayaran, atau catatan pelanggan sungguhan. Jika akun katalog tersedia, pemilik hanya boleh mengunggah foto dan materi yang dimiliki atau berizin untuk dipakai. Foto produk pada katalog yang diterbitkan bersifat publik; jangan unggah dokumen pribadi atau informasi rahasia.</p>
        </section>
        <section>
          <h2 className="font-bold text-stone-900 dark:text-white">3. Tanggung jawab pemilik katalog</h2>
          <p>Jika layanan katalog dibuka, pemilik usaha bertanggung jawab atas kebenaran produk, harga, ketersediaan, foto, hak penggunaan konten, nomor WhatsApp, pembayaran, pengiriman, pembatalan, dan pemenuhan pesanan. Catalove merencanakan perangkat lunak katalog; Catalove bukan penjual produk dan tidak mengatur kurir atau mengambil komisi pesanan dalam preview ini. Fitur order publik belum tersedia.</p>
        </section>
        <section>
          <h2 className="font-bold text-stone-900 dark:text-white">4. Paket dan pembelian layanan</h2>
          <p>Pro direncanakan Rp47.000 per bulan untuk memasukkan produk nyata dan membagikan katalog; pembayaran dan aktivasi otomatis belum tersedia. Jasa setup khusus juga belum ditawarkan melalui website. Angka mulai Rp299.000 untuk Business dan Rp799.000 untuk Enterprise adalah acuan awal, bukan penawaran final atau harga total. Jika layanan produksi siap, rincian tertulis harus memisahkan biaya setup, server/operasi, domain opsional, batas pemakaian, dukungan, dan cara berhenti sebelum pengguna menyetujui atau membayar. Tidak ada biaya yang ditagihkan melalui preview ini.</p>
        </section>
        <section>
          <h2 className="font-bold text-stone-900 dark:text-white">5. Server, ketersediaan, dan dukungan</h2>
          <p>Deployment preview situs menggunakan Vercel. Koneksi database dan autentikasi belum dikonfigurasi di deployment yang tersedia; perubahan editor tetap berada di browser. Hosting katalog produksi, pemulihan data, retensi, dukungan, dan target ketersediaan belum ditetapkan atau diverifikasi. Catalove belum menjanjikan uptime, backup, waktu respons dukungan, atau penyimpanan tanpa batas. Ketentuan layanan berbayar harus ditulis sebelum produk produksi dibuka.</p>
        </section>
        <section>
          <h2 className="font-bold text-stone-900 dark:text-white">6. Data, ekspor, dan permintaan bantuan</h2>
          <p>Informasi penyedia, data yang diproses, dan cara mengajukan permintaan data dijelaskan di <Link className="font-semibold text-[var(--storefront-accent)] underline" href="/privacy">Kebijakan Privasi</Link>. Penghapusan layanan klien belum otomatis; proses preview dan pilot akan dibahas tertulis sebelum data produksi diterima. Untuk pertanyaan paket atau permintaan terkait akun/data, hubungi Catalove melalui halaman <Link className="font-semibold text-[var(--storefront-accent)] underline" href="/contact">Kontak</Link>.</p>
        </section>
        <section>
          <h2 className="font-bold text-stone-900 dark:text-white">7. Batas dokumen ini</h2>
          <p>Halaman ini menjelaskan status dan aturan penggunaan preview. Ini bukan perjanjian layanan berbayar. Identitas badan usaha, ketentuan retensi final, kanal pengaduan formal, dan ketentuan komersial harus dilengkapi dan ditinjau sebelum Catalove menerima klien berbayar atau data pelanggan sungguhan.</p>
        </section>
      </div>
    </main>
  );
}
