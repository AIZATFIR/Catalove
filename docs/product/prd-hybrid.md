# PRD Catalove Hybrid

## Arah bisnis baru — dua jalur dari fondasi yang sama

Catalove mengembangkan tiga aset yang saling mendukung: portofolio komersial untuk mendapatkan proyek custom, commerce engine yang dapat dipakai ulang lintas klien, serta SaaS mandiri bagi penjual. Proyek custom boleh memakai infrastruktur dan storefront sendiri; klien tidak diwajibkan pindah ke SaaS Catalove.

Prioritas komersial terdekat adalah demo apparel/merchandise custom yang menunjukkan katalog, pilihan produk, kuantitas, ukuran, metode cetak, kebutuhan artwork dan estimasi harga dengan aturan deterministik. Demo harus memakai merek fiktif dan materi berizin, serta menyebut angka sebagai ilustrasi. Ia bukan bukti pelanggan, kontrak produksi atau hasil komersial.

Hipotesis harga proyek internasional ($500+ landing page, $1.000+ katalog custom, $2.000+ storefront dengan CMS, $3.500+ sistem quotation interaktif, $5.000+ platform custom dan pemeliharaan $50–200/bulan) hanya untuk perencanaan internal dan validasi penawaran. Jangan mengganti harga publik, menagih, atau menjanjikan lingkup dari angka ini. Harga setup lokal yang sudah ada juga tidak berubah.

Supabase tetap menjadi jalur infrastruktur SaaS ter-host dan dikerjakan terpisah. Selama layanan belum aktif, lanjutkan fitur lokal, fondasi commerce, demo, dokumentasi dan pengujian. Jangan berpura-pura bahwa autentikasi, pembayaran, penyimpanan remote atau publish sudah berhasil. Temuan apparel yang sudah diverifikasi dan implikasi demo dicatat di [riset komersial](COMMERCIAL-RESEARCH.md).

## Arah produk yang dikunci

Catalove adalah katalog jualan yang bisa dikelola pemilik usaha dari HP. Penjual menyimpan satu tautan untuk bio dan promosi; pembeli menemukan produk, memilih varian atau memberi detail pesanan, lalu melanjutkan ke WhatsApp atau checkout yang sudah dipilih penjual. Catalove tidak menjadi marketplace checkout lokal, tidak mengambil komisi transaksi, dan tidak menyediakan kurir. Penjual dan pembeli menyepakati ambil sendiri, pengiriman lokal atau kurir mereka secara langsung.

Pengalaman awal harus menunjukkan nilai itu sebelum meminta akun: buka contoh katalog, lihat jalur pembeli, lalu coba tampilan dengan data contoh. Pro Rp47.000 per bulan membuka produk nyata dan katalog publik. Draft tetap di perangkat. Hanya snapshot katalog terbit dan media yang dipakai katalog publik yang disimpan di server; setelah Pro habis, katalog publik ditutup dan data server tidak disimpan sebagai arsip pemulihan.

**Sasaran pertama:** usaha sosial dan lokal yang memasarkan lewat Instagram/WhatsApp, punya beberapa produk/varian, dan perlu mengubah harga, ketersediaan atau cara pesan tanpa mengirim ulang PDF atau meminta coder mengubah website. Contoh awal: bakery/preorder, florist, hampers, custom print/konveksi dan seller produk digital.

**Janji yang boleh dibuat:** satu katalog terkini, kontrol mandiri, dan pesan WhatsApp yang membawa detail pilihan pembeli. **Bukan janji:** tambahan traffic, transaksi selesai, pembayaran buyer terverifikasi, stok real-time, atau layanan pengiriman.

Harga Free 10 produk, Rp49.000 Pro, Rp149.000 Business, tema sekali beli dan white-label pada strategi yang ditempel pemilik adalah hipotesis untuk diuji. Model yang saat ini dipilih tetap preview sampel lokal dan Pro Rp47.000/bulan; harga atau batas itu tidak berubah dari dokumen hipotesis tanpa keputusan baru.

## Urutan produk

1. **P0 — Lengkapi seller dan buyer:** editor katalog, siklus produk, onboarding lokal, alur harga/varian/ketersediaan, keranjang dan WhatsApp. Catat setiap kontrol yang belum terbukti; jangan samakan unit test dengan alur pengguna berhasil.
2. **P1 — Commerce engine yang dipakai:** ekstrak aturan produk, variant, harga/quote, media, tema dan provider ke batas modul hanya ketika membantu demo atau workflow nyata.
3. **P2 — Flagship apparel:** bangun guided shopping, konfigurator 2D, ukuran dan pembagian kuantitas, artwork lokal, quotation rinci serta ringkasan inquiry.
4. **P3 — Fleksibilitas visual:** bawa token, section dan layout ke industri berbeda tanpa membuat tema yang sekadar variasi warna.
5. **P4 — Sales assets:** siapkan screenshot, demo walkthrough dan case-study template yang jujur; labeli demo konseptual.
6. **Later — Analitik, domain, reseller dan marketplace area:** hanya setelah ada bukti permintaan dan biaya operasi jelas.

Impor spreadsheet yang sudah ada dipertahankan sebagai workflow P0/P1: pratinjau dan validasi sebelum membuat draft. Penawaran custom harus menghitung deterministik, memakai asumsi terlihat, dan tidak disebut quotation final atau order yang terkonfirmasi.

Ukuran keberhasilan paling awal adalah seller dapat menambah dan memperbarui produk sendiri, lalu mengirim link yang tetap sama. Tes kualitatifnya: lima pemilik usaha dapat memasukkan produk pertama dan mengubah ketersediaan tanpa arahan langsung; uji kelanjutan penjualannya memisahkan klik WA dari pesanan yang benar-benar dikonfirmasi.

Seorang florist mengganti harga buket di HP, menutup pesanan Sabtu, lalu membagikan tautan lama. Pembeli memilih ukuran dan tanggal yang masih tersedia. Pesan WhatsApp sudah memuat detail yang biasanya harus ditanyakan admin. Ini contoh untuk diuji, belum menjadi klaim kemampuan aplikasi.

## Keputusan pemilik

> hybrid bro, kan dah kubilang jalan keduanya. yg penting mandiri gampang bgt dipake, yg mau lebih professional bisa kita bantu custom.

> awal bisa langsung nyoba, tanpa akun, terus begitu mau beli, gas diarahin pake qris ku, nanti ku kasih, sblm ke qris login google oauth 3 atau apa yg termudah, begitu udah nyangkut akun, selesai terverif dia bayar qris, udah deh dapet akun pro, itu dah bisa dpt database dan macem2,

> Langsung otomatis

> 47 ribu

**Harga awal Pro.** Rp47.000 per bulan untuk produk nyata dan publikasi katalog. Tampilkan harga sebelum login dan ulangi di ringkasan QRIS beserta periode akses.

**Aktivasi Pro.** Sejak rilis awal, pengguna yang melunasi tagihan valid mendapat Pro otomatis tanpa mengunggah bukti atau menunggu admin. Jika pengguna menutup tab, proses tetap berjalan. Saat masuk lagi, ia melihat status Pro. Draft lokal hanya tersedia di browser asal. Verifikasi otomatis tidak memberi izin mendebit pengguna pada periode berikutnya.

Kedua jalur memakai editor yang sama. Pembayaran QRIS di sini untuk membeli layanan Catalove. Pesanan produk milik penjual tetap mengikuti tujuan masing-masing produk.

## Pengalaman yang dirancang

| Tahap | Yang terlihat oleh pengguna | Syarat keberhasilan |
|---|---|---|
| Beranda | Coba buat katalog sebagai aksi utama. Lihat contoh dan bantuan desain sebagai pilihan sekunder | Di HP pesan Catalove terlihat sebelum carousel. Tidak ada login saat mulai |
| Coba | Pilih templat, susun bagian dan ubah warna dengan produk contoh | Pratinjau privat tanpa tautan berbagi. Saat ingin menambah produk sendiri, tampilkan harga Pro |
| Edit | Ketuk elemen untuk membuka satu panel. Pegangan drag, tombol naik/turun, batalkan dan ulangi tetap terjangkau | Tambah, sembunyikan, hapus, pulihkan dan susun ulang berulang kali tanpa elemen hilang. Keyboard HP tidak menutup kontrol |
| Bandingkan | Ringkasan rancangan, manfaat Pro, harga total, periode, kuota, perpanjangan dan bantuan | Tampilkan Rp47.000 per bulan. Selama preview, jelaskan bahwa pembayaran belum dibuka |
| Hubungkan | Lanjut dengan Google. Setelah kembali tampilkan akun, nama toko dan ringkasan draft | Batal kembali ke editor. Akun dengan toko lama perlu memilih tujuan tanpa menimpa data |
| Bayar | Nama merchant, nomor tagihan, nominal, masa berlaku, QRIS dinamis per tagihan dan petunjuk bayar dari HP yang sama bila didukung | Status dapat dibuka kembali. Saat konfirmasi terlambat tampilkan “Menunggu konfirmasi pembayaran. Tidak perlu bayar lagi.” Server memeriksa status otomatis |
| Aktif | Tampilkan Pro aktif, periode, kuota dan Tambah produk pertama | Lanjutkan desain dari browser asal. Pemilik kini dapat mengisi produk nyata |
| Terbit | Tinjau versi pembeli, perbaiki data yang kurang, terbitkan dan salin tautan | Pembeli anonim melihat versi yang disetujui. Draft berikutnya tetap privat |
| Custom | Kirim kebutuhan dan referensi lewat WA, terima rincian pekerjaan, biaya dan revisi, setujui preview | Pemilik memegang kontrol akhir. Cabut akses pendamping setelah serah terima |

## Cakupan katalog

- **Kanvas.** Templat awal bakery, florist, produk umum dan digital sebagai usulan. Edit judul, isi, foto, tombol, tautan, pembatas, daftar produk, urutan, jarak, tipografi, warna latar, teks dan aksen. Ganti templat dengan pratinjau dampak dan opsi kembali. Pertahankan kontrol tema. Di HP dan desktop, pemilik dapat menambah, menggeser, menyembunyikan/menampilkan kembali, menghapus lalu menambah kembali section. Section tersembunyi tetap mempertahankan ID, isi, konfigurasi dan posisi draft; setidaknya satu section harus tetap terlihat. Contoh visual tidak mendominasi layar pertama. Audio opsional lewat URL HTTPS yang diizinkan pemilik, diputar atas tindakan pengunjung.
- **Produk.** Buat dan edit dengan kontrak yang sama untuk foto, kategori, varian, harga, spesifikasi, ketersediaan manual, waktu persiapan dan tujuan. Pencarian dan penyaringan harus membantu pengunjung menemukan barang di katalog besar. Tautan produk tetap berfungsi setelah harga berubah.
- **Alur tambah produk.** Di ponsel, mulai dengan satu tombol besar “Tambah produk”. Foto dapat ditambahkan sekarang atau nanti; ketiadaan foto tidak menghalangi penjual menyiapkan nama, harga dan tujuan pesanan. Beri fallback gambar yang jelas di katalog sampai foto tersedia. Tujuan tampil sebagai empat kartu ikon yang bisa disentuh, bukan opsi tersembunyi di dropdown. Rincian kategori, deskripsi, varian, stok/preorder dan pertanyaan custom tetap bisa dibuka di bagian “Rincian produk”. Tawarkan simpan draft lokal yang jelas, tampilkan progres upload foto, dan pertahankan isian jika simpan/publikasi gagal. Ukur dari buka form hingga produk pertama tersimpan tanpa bantuan.
- **Beranda penjual.** Prioritaskan satu aksi utama yang bisa langsung dimengerti: tambah produk. Pesanan, status tayang, jadwal, dan desain tetap satu langkah dari halaman beranda. Hindari mengulang penjelasan fitur yang sudah tampak dari nama tombol dan statusnya.
- **Setup toko.** Saat katalog pertama kali dibuat, minta nama usaha, WhatsApp penjual, dan alamat katalog di satu form. Terangkan singkat bahwa WhatsApp dipakai pembeli untuk tanya/pesan. Validasi nomor di server; bila penyimpanan nomor gagal, pertahankan form dan izinkan kirim ulang tanpa membuat katalog duplikat.
- **Pembeli.** Toko memilih beberapa alur. Produk punya satu tindakan utama. Untuk preorder minta tanggal dan jumlah, untuk custom minta rincian relevan, untuk digital dukung tujuan checkout eksternal tervalidasi. Tampilkan status tutup sebelum meminta isian. Draf WA bisa diperiksa sebelum dikirim. Jangan mengklaim stok terpotong atau transaksi selesai.
- **Bantuan berbayar.** Usulan cakupan Business mulai Rp299 ribu untuk penyiapan katalog memakai templat. Enterprise mulai Rp799 ribu untuk penyesuaian merek sesuai penawaran. Angka ini acuan setup lama. Perjelas biaya Pro terpisah atau termasuk berapa periode dalam penawaran.

## Potensi dan batas ekonomi

[Lynk.id](https://lynk.id/pricing) menawarkan Basic gratis, Pro Rp99 ribu per bulan dan layanan custom, serta mencantumkan biaya transaksi. Harga tersebut hanya pembanding. Saat pesanan berlanjut di WA, Catalove tidak punya dasar menghitung omzet selesai. Pro bisa menjual kemudahan menyimpan, menerbitkan dan mengelola katalog. Jasa custom bisa menghasilkan pendapatan awal sekaligus memperlihatkan bagian editor yang sulit dipakai.

Risiko terbesar datang dari penjual yang hanya sesekali memperbarui PDF. Uji dahulu usaha yang sering mengganti harga, slot, varian atau koleksi. Bandingkan juga satu penjual digital yang sudah punya checkout. Jika manfaatnya hanya pada desain pertama, tawaran jasa mungkin lebih kuat daripada langganan.

**Usulan pilot.** Ajak enam usaha, masing-masing dua bakery, florist dan produk digital. Amati tugas pertama tanpa bantuan, lalu tawarkan bantuan dan catat waktunya. Bandingkan waktu update, kebutuhan tanya ulang di WA dan penggunaan kembali selama dua siklus penjualan. Gunakan data contoh atau catatan agregat dengan izin. Pisahkan minat, persetujuan penawaran dan pembayaran nyata.

**Ambang usulan.** Minimal empat dari enam menyelesaikan edit dan pratinjau mandiri dalam sepuluh menit, tiga kembali memperbarui katalog pada siklus berikutnya, dan dua bersedia menerima penawaran dengan nominal dan periode jelas. Satu kehilangan draft, akses lintas toko atau aktivasi keliru menghentikan perluasan sampai diperbaiki. Sampel kecil hanya membantu memilih iterasi berikutnya.

**Ilustrasi pendapatan.** Seratus langganan aktif yang membayar penuh menghasilkan Rp4.700.000 per bulan sebelum biaya. Kelayakan harga bergantung pada konsumsi media, dukungan dan biaya transaksi aktual.

**Biaya.** Catalove membayar penyedia. Hitung kontribusi bulanan per toko dari pendapatan bersih Pro dikurangi biaya pembayaran, media, transfer data dan waktu dukungan. Bagi biaya tetap bersama ditambah subsidi pengguna gratis dengan kontribusi positif untuk memperkirakan jumlah toko impas, bulatkan ke atas. Jika kontribusi nol atau negatif, perbaiki harga atau kuota dahulu. Catat margin jasa terpisah setelah waktu desain dan revisi. Asumsikan pendapatan iklan nol selama pilot.

**Keputusan pemilik.** “tidak, user mau make langsung buat produk nyata tuh harus pro, jgn 7 hari, cuma preview aja, ga bisa di share”

**Batas akses.** Pratinjau gratis memakai produk contoh tanpa input produk nyata, unggahan foto produk, tautan berbagi atau aksi pesan. Hanya Pro aktif yang dapat menjalankan toko. Saat Pro berakhir, akses publik langsung ditutup tanpa masa tenggang. Tidak ada penyimpanan katalog pascalangganan untuk pemulihan server. Pratinjau bergantung pada salinan di perangkat. Jelaskan risiko kehilangan data sebelum pembelian dan sebelum Pro berakhir. Usulan ekspor lokal memungkinkan pemilik membuat cadangan sendiri.

**Usulan teks sebelum mulai.** “Coba desain gratis dengan produk contoh. Aktifkan Pro Rp47.000/bulan untuk memasukkan produkmu dan membagikan katalog.”

**Saat pengguna ingin menjual.** Tampilkan tombol Aktifkan Pro dan opsi kembali ke pratinjau. Pertahankan desain saat login dibatalkan atau QRIS kedaluwarsa. Ukur aktivasi, penambahan produk pertama dan publikasi.

## Pilot penjualan

Usulan untuk divalidasi bersama pemilik. Fokus pertama pada brand yang mendapat pertanyaan lewat Instagram atau WA dan sering mengirim ulang variasi, harga atau ketersediaan. Contoh demonstrasi yang sama untuk semua calon pelanggan adalah dua buket dengan kartu berbeda, satu perubahan ketersediaan dan satu pesan WA yang siap diperiksa.

### Alur yang layak dijual

1. **Toko dalam tiga menit.** Setelah Pro aktif, mulai dari editor kosong dengan foto dan harga siap. Pilih tema, masukkan nomor WA, unggah satu produk, lalu buka tautan terbit di perangkat kedua. Catat waktu sampai berhasil, bantuan yang diminta serta kegagalan. Catat waktu login dan pembayaran terpisah dan waktu keseluruhan sejak kunjungan pertama. Jangan mengiklankan tiga menit sebelum ada hasil.
2. **Keranjang WA.** Pembeli memilih beberapa produk, varian, jumlah dan catatan per item. Misalnya dua buket ukuran M, masing-masing bertuliskan “Untuk Ibu” dan “Untuk Rani”. Pesan harus mempertahankan kedua tulisan, subtotal dan tujuan toko. Pembeli yang menekan Kirim. Usulan jalur WA langsung menghindari kewajiban mengisi identitas sebelum bertanya. Pertahankan alur pesanan tercatat untuk toko yang menggunakannya.
3. **Ketersediaan.** Penjual dapat menandai tersedia, habis atau PO tutup dari HP. Pembeli yang masih membuka keranjang mendapat informasi perubahan sebelum lanjut ke WA. Produk habis tetap dapat dilihat jika penjual menginginkannya. Hitungan unit otomatis masih perlu bukti kebutuhan.
4. **Analitik ringan.** Ukur tampilan produk, penambahan ke keranjang dan klik menuju WA per toko. Pisahkan kunjungan demo dan pemilik. Hindari menyimpan isi pesan atau nomor pembeli untuk metrik. Konfirmasi transaksi memerlukan bukti terpisah dari penjual.

### Uji distribusi

- Pilih 30 brand berdasarkan variasi produk, frekuensi perubahan dan cara pesan yang dapat diamati. Catat dugaan hambatan dan tanyakan kepada pemilik. Pilih enam untuk uji penggunaan awal. Minta izin sebelum memakai materi brand. Gunakan contoh privat dalam sesi bersama selama batas preview berlaku.
- Usulan pembuka percakapan untuk ditinjau pemilik. “Kak, kalau pelanggan pilih dua produk dengan warna dan ukuran berbeda, biasanya detailnya dicatat di mana? Aku bisa tunjukkan contoh satu keranjang yang langsung merapikan pesan WhatsApp.”
- Catat jumlah yang dihubungi, merespons, melihat demo, menerima penawaran, membayar Pro, terbit, memperbarui sendiri dan memperpanjang. Bedakan mandiri dari dibantu, termasuk menit kerja dan pendapatan jasa. Jangan menghubungi calon pelanggan sebagai bagian dari perencanaan.
- Sasaran usulan adalah 10 toko berbeda dengan pembayaran Pro terverifikasi. Jika seluruhnya berasal dari 30 prospek, dibutuhkan 33,3% konversi. Ini target, bukan proyeksi. Sepuluh langganan penuh menghasilkan Rp470.000 per bulan sebelum biaya. Ukur perpanjangan pada toko yang sudah mencapai akhir periode.
- Jika respons rendah, tinjau segmen dan pembuka percakapan. Jika demo menarik tetapi calon pelanggan tidak membayar, dalami keberatan harga, kebutuhan dan kepercayaan. Jika sudah membayar tetapi belum terbit, amati langkah yang macet. Otomatiskan pekerjaan setup yang berulang setelah polanya jelas.

### Model pilot yang dipilih

> Tetap preview lokal, Pro Rp47rb

Calon penjual mencoba desain dengan produk contoh di browser. Produk nyata dan tautan publik tersedia setelah Pro aktif. Uji kesediaan membayar pada harga Rp47.000 per bulan sambil mencatat biaya dan perpanjangan.

### Opsi komersial yang belum disetujui

| Usulan | Bukti untuk menilai |
|---|---|
| Free publik 10 produk dengan atribusi Catalove, opsi di luar pilot | Bandingkan pelanggan berbayar hasil rujukan terhadap biaya media, moderasi dan perpindahan dari Pro. Perlu perubahan aturan publikasi |
| Pro Rp49.000 per bulan, opsi di luar pilot | Selisih Rp20.000 per bulan pada 10 toko dibanding harga awal. Uji penawaran terpisah dan catat harga yang dijanjikan |
| Business Rp149.000 per bulan | Uji kebutuhan domain sendiri, analitik dan dukungan. Bedakan nama dan isi dari jasa setup Business sekali bayar |
| Tema Rp99.000–299.000 sekali beli | Mulai dengan tema yang sering diminta. Jelaskan lisensi, pembaruan dan kebutuhan Pro untuk publikasi |
| Setup Rp299.000–799.000 | Bandingkan jam pengerjaan dan revisi. Harga lama memakai kata mulai, batas atas tetap perlu kesepakatan |
| White-label agency Rp999.000 per bulan | Uji kebutuhan kelola banyak toko, izin tim dan margin sebelum menawarkan |

Tema fashion, florist dan bakery menjadi kandidat awal. Furniture, hampers dan parfum menyusul sesuai permintaan. Domain sendiri memerlukan verifikasi kepemilikan, sertifikat dan prosedur pemutusan domain. Catat opsi marketplace tema, starter kit, API berbayar, widget dan lisensi lokal sebagai peluang terpisah. Integrasi Folio hanya layak dievaluasi dengan persetujuan pengguna dan sumber data transaksi yang sah. Klik WA tidak membuktikan pendapatan.

## Penyimpanan katalog Pro

Server menyimpan versi terbit beserta media yang digunakannya selama Pro aktif. Draft produk dan desain, termasuk foto yang belum diterbitkan, tetap di browser. Dari perangkat lain, penjual dapat mulai mengedit versi terbit yang tersedia. Beri tahu pengguna bahwa perubahan lokal belum ikut pindah. Jika penerbitan gagal, pembeli tetap melihat versi sebelumnya dan pemilik bisa mencoba ulang dari draft yang sama.

### Pertanyaan pemesanan per produk

Penjual dapat menambahkan sampai delapan pertanyaan ke sebuah produk: teks, pilihan, tanggal atau catatan. Ini menangkap detail yang biasanya ditanyakan ulang lewat WhatsApp, misalnya ukuran, tanggal acara, tulisan kartu atau warna. Label dan pilihan dibersihkan di client dan server, pertanyaan wajib divalidasi sebelum menyiapkan pesan. Konfigurasi menjadi bagian dari JSON settings toko. Jawaban pembeli hanya berada di halaman saat itu sampai tombol WhatsApp membuka pesan; Catalove tidak mengirim atau menyimpan jawaban tersebut. Di keranjang lokal, jawaban ikut catatan baris produk agar setiap varian khusus tetap terpisah.

Saat ini kontrak form ini mendukung jalur WhatsApp dan keranjang browser. Jalur intake pesanan server tetap tertutup oleh kebijakan launch; jangan menganggap pertanyaan custom tercatat di database atau tersedia pada order terkelola sebelum endpoint dan skema order divalidasi end-to-end. Unit test mencakup sanitasi field, batas dan validasi wajib. Uji form seller Pro yang benar-benar tersimpan, sesi pembeli di perangkat lain dan WhatsApp nyata masih diperlukan pada tenant yang memiliki akses Pro.

## Materi pelaksanaan

Gunakan [audit dan rancangan](rancangan-hybrid.md), [kriteria penerimaan](requirements-hybrid.json) dan [brief](rencana-pilot-catalove.md) bersama. Ketentuan fitur lama tetap dirujuk lewat [PRD editor](../superpowers/specs/2026-12-08-catalove-catalog-creator-prd.md). Status preview lama berlaku sampai jalur berbayar terverifikasi.
