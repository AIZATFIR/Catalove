# Audit dan rancangan teknis Catalove Hybrid

## Arah produk aktif — 23 Desember 2026

Catalove punya tiga jalur yang berbagi fondasi: portofolio untuk proyek custom, commerce engine yang bisa dipakai ulang tanpa memaksa klien pindah SaaS, dan katalog mandiri untuk penjual social commerce/lokal. Di jalur katalog, penjual dapat mulai dari HP dengan nama/harga/cara pesan dan menambahkan foto sekarang atau nanti. Pembeli memilih produk dan melanjutkan ke WhatsApp atau checkout yang dikonfigurasi penjual. Pengiriman disepakati langsung; Catalove tidak menyiapkan kurir atau mengambil komisi transaksi.

Free tetap pratinjau privat dengan contoh dan draft lokal. Produk nyata, terbit, dan berbagi link memerlukan Pro Rp47.000/bulan. Jasa setup Business/Enterprise adalah jalur tambahan untuk pelanggan yang meminta bantuan branding. Marketplace berbasis area, ads, analitik dan pengelolaan stok otomatis tetap di luar build awal.

**UX P0:** tampilkan nama, harga, status dan cara pesan lebih dulu; foto boleh ditambahkan nanti, rincian lain dilipat. Tombol cukup besar untuk HP dan memakai label ringkas. Klaim “toko dalam tiga menit” hanya boleh dipakai setelah diuji dengan penjual tanpa bantuan.

**Bukti browser lokal 23 Desember:** tombol tambah section Katalog membentuk section kedua; enam produk contoh muncul; setelah reload lalu kembali ke Canvas Mode, section dan produk contoh tetap ada pada draft lokal. Ini bukti satu alur editor dasar saja, bukan validasi semua field, WhatsApp, akun, publikasi atau deployment.

Kajian statis atas main di b19d036. Rujukan baris mengikuti revisi tersebut. Belum ada pengujian browser, pengecekan database live atau transaksi pada sesi perencanaan ini.

## Gap dari kode saat ini

| Prioritas | Bukti | Dampak dan tindakan |
|---|---|---|
| P0 | [Penyimpanan lokal](../../src/lib/business-settings.ts#L149) dan [CTA kanvas](../../src/app/%28storefront%29/page.tsx#L632) | Tamu dapat mencoba. Belum ditemukan transfer lengkap dari browser ke akun. Siapkan salinan draft sebelum keluar ke Google |
| P0 | [Writer](../../src/lib/debounced-writer.ts#L27), [aksi terapkan](../../src/app/%28storefront%29/page.tsx#L430), [perbandingan urutan](../../src/lib/canvas-sections.ts#L216) | Kegagalan bisa tertelan, kanvas ditutup sebelum balasan dan indikator hanya membandingkan urutan. Gunakan revisi untuk seluruh isi serta tunggu konfirmasi server |
| P0 | [Edit produk](../../src/app/%28admin%29/admin/products/%5Bid%5D/page.tsx#L365) | Produk dan pilihan alur tersimpan terpisah. Pastikan keduanya berhasil atau tawarkan ulang bagian yang gagal tanpa membuat produk baru |
| P0 | [Kebijakan signup](../../src/lib/auth/signup-policy.ts) dan [API toko](../../src/app/api/stores/route.ts#L19) | POST mensyaratkan flag, Turnstile terkonfigurasi dan pengguna terverifikasi. Belum ditemukan callback Google ke checkout. Selaraskan kebijakan pendaftaran, callback, RPC dan pilot |
| P0 | [Skema](../../supabase/migrations/202611260001_store_tenants.sql#L10) dan [tipe toko](../../src/lib/services/store-service.ts#L12) | Free, Business dan Enterprise sudah ada. Belum ada Pro di kontrak ini. Periksa seluruh fungsi kuota, admin dan paket lama sebelum migrasi |
| P0 | Rute API dan migrasi yang ditinjau belum memperlihatkan penagihan QRIS Pro | Perlu tagihan, bukti merchant, hak akses, pemulihan dan audit. Jangan memakai order pembeli toko sebagai tagihan Catalove |
| P1 | [Publikasi](../../src/app/api/stores/route.ts#L55) mensyaratkan WA dan produk aktif | Untuk produk digital dengan checkout eksternal saja, validasi tujuan sesuai alur. Pertahankan validasi WA pada produk yang memerlukannya |
| P1 | [Tes kanvas](../../tests/canvas-sections.test.ts#L132) dan [tes layanan order](../../tests/e2e-order-flow.test.ts#L1) | Ada bukti cakupan fungsi. Perlu simulasi browser penjual dan pembeli terpisah, reload dan koneksi terputus |

Pertahankan [undo, redo dan preset](../../src/components/storefront/LiveCustomizerDock.tsx#L442) serta [penyusunan pesan pembeli](../../src/components/storefront/OrderForm.tsx#L98). Cocokkan dengan perilaku aktual sebelum mengganti komponen.

## Temuan untuk pilot penjualan

Kajian statis atas b19d036. Perilaku browser masih perlu dibuktikan.

- [CartContext](../../src/context/CartContext.tsx#L100) memasukkan catatan personalisasi ke identitas baris, dan [CartDrawer](../../src/components/storefront/CartDrawer.tsx#L72) membawa catatan itu ke endpoint keranjang WA. Tes pesan kini memastikan dua buket dengan produk dan varian sama namun tulisan kartu berbeda tetap jadi dua baris. Uji perubahan kuantitas terpisah, reload browser, dan alur dari form produk masih perlu dijalankan pada katalog penjual berizin.
- [CartDrawer](../../src/components/storefront/CartDrawer.tsx#L75) memeriksa izin penerimaan order, meminta identitas dan membuat order sebelum menyusun WA. Pemetaan ke layanan tidak menyertakan catatan per baris. Usulan mode WA langsung harus dipilih toko dan diperiksa terpisah dari izin order tercatat. Hormati status demo, masa aktif dan penutupan pesanan. Validasi ulang harga dan ketersediaan sebelum membuka WA.
- [Daftar produk admin](../../src/app/%28admin%29/admin/products/page.tsx#L639) menawarkan sembunyikan dan tayangkan. Uji status habis terpisah dari visibilitas. Ukur selang waktu dari simpan berhasil sampai perubahan terlihat pada browser pembeli.
- [Preset industri](../../src/lib/data/universal-presets.ts#L386) mencakup fashion, bakery dan florist. Uji ulang dengan produk penjual. Keberadaan preset belum membuktikan tema premium atau waktu terbit tiga menit.

## Rancangan yang diusulkan

1. **Tamu.** Simpan templat, warna, urutan blok dan ID contoh di browser. Pakai data contoh bawaan dengan aksi simulasi. Jangan menerima data produk nyata, unggahan atau tujuan transaksi. Beri tahu pengguna bila penyimpanan lokal gagal.
2. **Identitas.** Gunakan [Google melalui Supabase Auth](https://supabase.com/docs/guides/auth/social-login/auth-google) dengan OAuth 2.0, PKCE dan callback yang diizinkan. Server memvalidasi sesi. OAuth hanya membuktikan identitas. Tunjukkan email dan draft sebelum membayar. Pertahankan login lama. Hindari menaruh isi draft atau token di URL.
3. **Desain lokal.** Simpan hanya di browser asal sepanjang login dan pembayaran. Jangan kirim isi desain ke server melalui API, URL, log atau analitik. Tampilkan peringatan jika penyimpanan browser gagal.
4. **Tagihan.** POST /api/billing/invoices menerima kode penawaran dan menentukan akun dari sesi. Server menentukan pemilik, harga IDR, periode, merchant, masa berlaku dan hak dari versi penawaran. Penawaran Pro awal bernilai 47000 IDR untuk satu bulan. Ambil nominal dari penawaran server dan cocokkan dengan nilai QRIS. Abaikan perubahan harga dari browser. Klik ulang mengembalikan tagihan aktif yang sama. GET /api/billing/invoices/{id} hanya untuk pemilik atau operator berwenang. Tampilkan pemulihan pembayaran dari akun jika tab ditutup.
5. **Verifikasi otomatis sejak awal.** Buat QRIS dinamis dengan referensi unik per tagihan melalui penyedia yang mendukung akun merchant Catalove. Gambar QRIS statis saja tidak menyediakan konfirmasi server. Terima webhook melalui endpoint server, verifikasi keasliannya sesuai panduan penyedia dan cocokkan merchant, referensi, mata uang, nominal serta status sukses final. Simpan event secara tahan gangguan sebelum mengakui penerimaan. Abaikan duplikat dan kabar lama. Status dari browser atau gambar bukti tidak memberi hak akses.

   **Pemulihan otomatis.** Pekerja terjadwal memeriksa tagihan tertunda melalui API status meski browser ditutup. Gunakan jeda bertambah sesuai batas penyedia, cek kembali di sekitar kedaluwarsa dan rekonsiliasi transaksi terlambat. Jalankan hasil API dan webhook melalui fungsi pelunasan yang sama. Bila penyedia tidak tersedia, pertahankan status belum pasti dan coba lagi. Hanya selisih atau kegagalan berulang memicu peringatan operator. Pastikan proses aktivasi yang terputus juga dilanjutkan otomatis.

   **Pemilihan penyedia.** Uji QRIS merchant, webhook autentik, pemeriksaan status, biaya transaksi, pencairan, refund dan sandbox. [Dokumentasi Midtrans](https://docs.midtrans.com/docs/https-notification-webhooks) menjelaskan pemulihan lewat Get Status dan notifikasi tidak berurutan. [Panduan Xendit](https://docs.xendit.co/v1/docs/handling-webhooks) membahas event berulang. Keduanya referensi teknis. Konfirmasi dukungan akun sebelum memilih.
6. **Aktivasi.** Catat pelunasan dan berikan Pro sekali per tagihan meski tab ditutup. Saat kembali ke browser asal, pengguna dapat melanjutkan desain lokal. Publikasi memerlukan tindakan pemilik.
7. **Pemakaian.** Selama Pro aktif, simpan hanya versi terbit dan media yang digunakan. Draft dan foto yang belum diterbitkan tetap di browser. Pisahkan paket layanan dari jasa desain. Petakan hak paket lama secara eksplisit, jangan menurunkan hak pelanggan lama. Uji batas kuota di API, SQL dan storage. RLS melindungi draft, tagihan, data toko dan media privat. Klien tidak boleh menulis status pembayaran atau paket.
8. **Publikasi.** Simpan revisi kerja di browser. Jadikan penerbitan satu operasi yang mengganti versi publik setelah konten dan media lolos validasi. Bersihkan unggahan yang tersisa dari penerbitan gagal dan media yang tidak lagi dipakai. Tolak penerbitan dari versi dasar yang tertinggal agar satu perangkat tidak menimpa perangkat lain diam-diam. Terbitkan snapshot lengkap setelah validasi konten, harga dan tujuan berhasil. Tolak konflik revisi dengan opsi pulihkan. Perbarui cache tautan toko dan produk. Tampilkan berhasil hanya setelah server mengakui versi tersebut. Uji di sesi anonim.
9. **Bantuan.** Catat ruang lingkup, biaya, akses pendamping terbatas waktu, revisi, persetujuan pemilik dan pencabutan akses. Tanpa berbagi kata sandi. Penjual tetap bisa mengedit hasil akhir.

## Batas uji coba

Mode coba hanya menampilkan pratinjau privat dengan produk contoh. Periksa hak Pro di server, RPC, RLS dan storage sebelum menerima produk, foto, publikasi atau pesanan. Login atau tagihan tertunda tidak cukup. Pisahkan demo resmi dari katalog penjual.

**Kedaluwarsa tanpa tenggang.** Setiap permintaan publik harus memenuhi status terbit dan periode aktif menurut jam server, dengan batas akhir eksklusif. Pada waktu berakhir, tolak akses ke isi toko, detail produk, API, media privat dan aksi pesan. Tampilkan pemberitahuan netral pada URL lama. Batasi umur cache dan URL media hingga batas akses. Periksa ulang hak saat halaman lama mengirim pesanan. Tanpa retensi pemulihan server, pratinjau hanya membaca salinan lokal. Usulan pembersihan harus mengecek ulang status perpanjangan dan membatasi penghapusan ke konten toko terkait. Dokumentasikan siklus cache dan cadangan sebelum menjanjikan penghapusan fisik. Tidak ada instruksi menghapus data yang ada. Salinan yang sudah diunduh pihak lain tidak dapat ditarik kembali.

## Konfigurasi Google Login

Atur Google sebagai penyedia di Supabase khusus Catalove. Di Google Cloud, gunakan callback Auth Supabase yang tercantum di dashboard Supabase. Di allowlist URL Supabase, tambahkan URL aplikasi dengan jalur `/api/auth/google/callback`. Atur `CATALOVE_AUTH_ORIGIN` ke origin rilis tersebut dan aktifkan `CATALOVE_GOOGLE_OAUTH_ENABLED`. Simpan rahasia Google di pengaturan penyedia Supabase. Akses ke checkout memerlukan email terverifikasi dan pemeriksaan izin admin toko tetap berjalan terpisah.

## Konfigurasi checkout Midtrans

Migrasikan skema penagihan di lingkungan uji terlebih dahulu. Isi `MIDTRANS_MODE`, `MIDTRANS_MERCHANT_ID` dan `MIDTRANS_SERVER_KEY` dari akun merchant QRIS yang sesuai, lalu daftarkan `/api/billing/midtrans/notification` sebagai URL notifikasi Midtrans. Setelah checkout dan notifikasi lulus uji, aktifkan `CATALOVE_QRIS_CHECKOUT_ENABLED` di lingkungan terkait. Tagihan sandbox memakai akses terpisah dari produksi. Pemulihan lewat halaman checkout tersedia. Untuk pemulihan tanpa tab terbuka, jadwalkan GET ke `/api/billing/reconcile` dengan header Authorization yang berisi Bearer dan nilai `CRON_SECRET`. Sasaran awal satu kali tiap lima menit. Ukur antrean saat volume naik. Server mengambil hingga lima tagihan per pemanggilan, mencoba lagi setelah gangguan, dan memeriksa pembayaran terlambat hingga 48 jam setelah kedaluwarsa. Sambungkan penjadwal saat menyiapkan lingkungan rilis.

## Foto katalog Pro

Unggahan toko Pro memakai bucket privat dan ikut dihitung dalam batas media bersama. Rute foto hanya merespons jika versi publik masih aktif dan produk memakai foto tersebut, atau jika pengelola dengan akses aktif membukanya. Lewati cache pengoptimal gambar untuk rute ini. Foto lama yang telah memakai bucket publik mengikuti alur lama. Penyimpanan aktif dibersihkan melalui GET `/api/billing/cleanup`, dengan header Authorization yang memakai `CRON_SECRET`. Aktifkan `CATALOVE_EXPIRED_CLEANUP_ENABLED` saat penjadwal siap. Prosedur memeriksa pelunasan ulang, membuang katalog dan mengantrekan penghapusan foto melalui Storage API. Simpan slug, bukti pembayaran, dan snapshot pesanan lama. Penjual yang kembali harus menerbitkan ulang dari data yang masih dimilikinya. Siklus penyimpanan cadangan infrastruktur perlu dicatat sebelum menawarkan batas waktu penghapusan fisik.

## Kontrak data usulan

| Data | Batas yang harus dijaga |
|---|---|
| Desain lokal | Pengaturan dan revisi tersimpan di browser. Tidak ada tabel klaim draft saat checkout |
| billing_invoices | Akun dan toko bila tersedia, penawaran, jumlah, periode, jatuh tempo dan status. Harga tersimpan tetap |
| payment_events | Identitas penyedia dan event unik, referensi transaksi unik untuk pelunasan, hasil verifikasi dan waktu. Simpan data minimum |
| entitlements | Satu pemberian akses per invoice, toko, jenis hak, waktu mulai dan akhir. Hak efektif dihitung server |
| catalog_revisions | Toko, nomor revisi, isi privat dan penunjuk versi terbit. Pembeli hanya membaca versi publik |
| audit_log | Aktor, aksi, subjek, alasan, waktu dan hasil. Batasi akses. Jangan log token atau data pembayaran mentah |

Pisahkan status pelunasan dari status akses. Rekonsiliasi pembayaran terlambat, selisih dan refund. Event lama tidak boleh menurunkan status terverifikasi. Tentukan ekspor lokal dan aturan refund secara terpisah dari penutupan akses publik.

## Urutan pelaksanaan untuk agent berikutnya

| Tahap | Keluaran dan bukti |
|---|---|
| 1. Editor | Reproduksi kegagalan simpan dan perbaiki pemulihan. Rekam edit cepat, drag, hapus, tambah ulang, offline dan reload di 360 px serta desktop |
| 2. Akun | Uji Google batal, login ulang, salah akun, konflik toko dan keberlanjutan draft lokal. Pastikan produk contoh tidak ikut terbit |
| 3. Penawaran | Uji kelayakan Rp47.000 per bulan. Tetapkan kuota, biaya provider, dukungan, pembersihan data dan penyedia QRIS otomatis. Uji pemahaman calon pembeli tanpa transaksi riil |
| 4. Pembayaran | Uji sandbox tanpa admin dan dengan tab tertutup. Simulasikan webhook hilang, balapan webhook dengan pemeriksaan status, sukses, duplikat, urutan terbalik, nominal salah, telat dan kegagalan aktivasi. Cocokkan satu pelunasan dengan satu hak |
| 5. Toko | Verifikasi akses pembeli dari perangkat lain, penolakan akses toko lain, kuota dan publikasi. Uji toko lama, tutup PO, link produk serta WA dan checkout eksternal |
| 6. Pilot | Latih pemulihan cadangan, rekonsiliasi dan pencabutan akses pendamping. Pastikan harga, privasi, dukungan dan persetujuan siap. Ukur pilot sesuai PRD |

Untuk setiap tahap, catat versi kode, lingkungan, ID persyaratan, hasil aktual dan bukti tersanitasi. Jalankan tes terfokus, npm test, npm run lint, npx tsc --noEmit dan npm run build pada tahap implementasi. Uji migrasi dan pemulihan di database terisolasi. Jika aktivasi bermasalah hentikan pembuatan tagihan baru, pertahankan riwayat dan proses pembayaran yang sudah masuk. Jangan menyamakan hasil lokal dengan kesiapan layanan live.
