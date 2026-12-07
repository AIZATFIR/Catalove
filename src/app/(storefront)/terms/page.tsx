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
      <p className="mt-4 text-sm text-stone-500">Terakhir diperbarui: 28 November 2026</p>

      <aside className="mt-8 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm leading-6 text-amber-950 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-100">
        <h2 className="font-bold">Catalove masih dalam preview</h2>
        <p className="mt-1">Demo ini bukan layanan produksi. Pendaftaran akun baru dan penerimaan pesanan pelanggan belum dibuka. Jangan masukkan data pembeli sungguhan. Belum ada pembayaran atau tagihan otomatis di website.</p>
      </aside>

      <div className="mt-10 space-y-8 text-sm leading-7 text-stone-700 dark:text-stone-300">
        <section>
          <h2 className="font-bold text-stone-900 dark:text-white">1. Ruang lingkup preview</h2>
          <p>Catalove adalah perangkat lunak katalog digital untuk membantu pemilik usaha menampilkan produk dan mengelola informasi toko. Halaman contoh dapat dilihat tanpa membuat akun. Akses akun gratis akan dibuka setelah perlindungan autentikasi dan penyimpanan siap. Perubahan pada demo browser dapat bersifat sementara dan tidak boleh dijadikan satu-satunya salinan data usaha.</p>
        </section>
        <section>
          <h2 className="font-bold text-stone-900 dark:text-white">2. Data dan konten yang boleh digunakan</h2>
          <p>Gunakan data contoh saat mencoba preview. Jangan masukkan nomor telepon, alamat, instruksi pembayaran, atau catatan pelanggan sungguhan. Jika akun katalog tersedia, pemilik hanya boleh mengunggah foto dan materi yang dimiliki atau berizin untuk dipakai. Foto produk pada katalog yang diterbitkan bersifat publik; jangan unggah dokumen pribadi atau informasi rahasia.</p>
        </section>
        <section>
          <h2 className="font-bold text-stone-900 dark:text-white">3. Tanggung jawab pemilik katalog</h2>
          <p>Pemilik usaha bertanggung jawab atas kebenaran produk, harga, stok, foto, hak penggunaan konten, nomor WhatsApp, pembayaran, pengiriman, pembatalan, dan pemenuhan pesanan. Catalove menyediakan perangkat lunak katalog dan tidak menjadi penjual produk atau pemroses pembayaran pelanggan. Fitur order publik pada preview sedang dinonaktifkan.</p>
        </section>
        <section>
          <h2 className="font-bold text-stone-900 dark:text-white">4. Paket dan pembelian layanan</h2>
          <p>Harga mulai paket Business adalah Rp299rb dan Enterprise Rp799rb sebagai biaya setup satu kali; harga ini bukan total akhir atau biaya server bulanan. Katalog produksi belum tersedia. Tombol WhatsApp hanya membuka draf pertanyaan dan tidak mengirim pesan otomatis, mengikat pembelian, atau menagih pembayaran. Jika layanan produksi siap, Catalove mengelola dan membayar provider server; calon klien membayar Catalove hanya sesuai penawaran yang disetujui. Sebelum pekerjaan berbayar dimulai, penawaran tertulis harus memisahkan biaya setup satu kali, biaya layanan server/operasi bulanan dan tanggal mulainya, domain opsional beserta perpanjangannya, batas pemakaian, dukungan, serta cara ekspor dan berhenti. Tidak ada biaya sampai calon klien menyetujui penawaran tersebut.</p>
        </section>
        <section>
          <h2 className="font-bold text-stone-900 dark:text-white">5. Server, ketersediaan, dan dukungan</h2>
          <p>Preview menggunakan Vercel untuk situs dan Supabase Free untuk autentikasi, database, serta foto katalog. Supabase Free dapat dipause setelah tidak aktif dan tidak menyediakan backup otomatis. Hosting produksi katalog klien, pemulihan data, jadwal retensi, waktu respons dukungan, dan target ketersediaan belum ditetapkan atau diverifikasi. Karena itu Catalove belum menjanjikan uptime, backup, dukungan dengan waktu respons tertentu, atau penyimpanan tanpa batas. Ketentuan yang berlaku untuk layanan berbayar harus ditulis khusus dalam penawaran/perjanjian setelah sistem produksi siap.</p>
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
