# Catalove dari demo ke katalog penjual

Pemilik usaha bisa mengganti harga, foto, dan jadwal pesanan dari HP tanpa meminta bantuan pengembang. Pembeli membuka tautan yang sama dan membawa detail pilihannya ke penjual.

## Keputusan produk

Jalur mandiri dan bantuan profesional berjalan bersamaan. Pengguna mencoba katalog tanpa akun. Saat membeli Pro, pengguna masuk dengan Google atau cara setara yang mudah, menghubungkan rancangan, lalu membayar lewat QRIS milik Catalove. Setelah pelunasan terverifikasi, akun mendapat akses Pro. Sejak rilis pertama, server memverifikasi pembayaran dan mengaktifkan Pro otomatis tanpa persetujuan admin. Pilih penyedia yang menghubungkan transaksi dengan tagihan dan mendukung pemeriksaan status dari server. Kecocokan akun merchant milik pemilik belum diketahui.

**Harga awal Pro ditetapkan Rp47.000 per bulan.** Jasa penyiapan dan desain custom mengikuti penawaran terpisah. Aktivasi otomatis setelah pembayaran tidak berarti debit otomatis setiap bulan.

**Gratis hanya untuk pratinjau privat.** Pengguna mencoba desain dengan produk contoh. Memasukkan produk nyata, menyimpan katalog online, menerbitkan, membagikan dan menerima pesanan memerlukan Pro aktif. Login saja belum membuka fitur ini.

**Tanpa masa tenggang.** Begitu Pro berakhir, tautan toko dan produk berhenti menampilkan isi. Tidak ada masa simpan katalog di server untuk pemulihan setelah Pro berakhir. Pratinjau hanya tersedia jika salinan lokal masih ada.

| Pengguna | Alur yang dituju |
|---|---|
| Mandiri | Coba desain dengan contoh → login → cek desain → QRIS → Pro aktif → masukkan produk nyata → terbitkan |
| Dibantu | Lihat contoh → diskusi kebutuhan → penawaran → desain dan revisi → persetujuan → kelola sendiri |
| Pembeli toko | Buka tautan → pilih produk dan detail → lanjut ke WA atau checkout penjual |

## Dokumen pendukung

- [PRD dan evaluasi potensi](prd-hybrid.md) memuat rancangan layar, paket dan ukuran keberhasilan pilot.
- [Audit gap, rancangan teknis dan urutan kerja](rancangan-hybrid.md) menelusuri kode hingga risiko pembayaran dan pemulihan.
- [Requirements JSON](requirements-hybrid.json) berisi skenario dan hasil yang perlu dibuktikan.

## Ruang lingkup

- Bandingkan kondisi repo dengan [visi produk](PRODUCT_VISION.md) dan [persyaratan sebelumnya](catalog-creator-requirements.json). Bedakan fitur demo, fitur toko, dan hasil yang sudah teruji.
- Susun PRD, rancangan alur penjual dan pembeli, persyaratan JSON, urutan kerja, serta cara menguji tiap hasil.
- Nilai potensi layanan mandiri dan jasa penyiapan katalog. Pisahkan biaya awal, biaya layanan berkala dan domain.

## Titik awal

Repo lokal ada di `main` pada `b19d036`. Riwayat terbaru menyebut mode kanvas publik. [README](../../README.md) menjelaskan bahwa mode lokal menyimpan perubahan di browser. Status lintas perangkat dan layanan yang sedang tayang perlu bukti tersendiri.

## Potensi yang perlu diuji

Toko yang sering mengganti menu PDF punya alasan untuk pindah jika pemilik bisa menutup preorder sekali dan semua orang yang membuka tautan lama melihat status terbaru. Ukur apakah toko memakai kembali tautan itu saat menu berikutnya berubah dan berapa banyak bantuan yang mereka minta. Kesediaan membayar masih perlu diuji.

## Penyimpanan lokal

**Draft Pro tetap lokal.** Server menyimpan versi katalog terakhir yang berhasil diterbitkan dan media yang dipakai versi tersebut selama Pro aktif. Perangkat lain dapat membuka versi terbit. Perubahan yang belum diterbitkan hanya tersedia di browser yang mengerjakannya.

Draft tetap di browser saat mencoba, login dan membayar. Jika data browser dihapus atau pengguna pindah perangkat, draft lokal tidak ikut pulih lewat login. Akun dan pembayaran memerlukan layanan server. Tautan publik yang tetap bisa dibuka ketika HP penjual mati memerlukan salinan online selama Pro aktif.

## Usulan mengejar 10 pelanggan pertama

Uji Catalove sebagai etalase ringan untuk penjualan dari Instagram ke WhatsApp. Prioritaskan toko pertama yang cepat dibuat, keranjang dengan catatan per item dan perubahan ketersediaan dari HP. Ukur apakah penjual kembali memperbarui katalog dan membayar perpanjangan.

[Usulan pilot penjualan di PRD](prd-hybrid.md#pilot-penjualan) membahas 30 calon pelanggan, target 10 toko berbayar, pengujian harga dan usulan fitur lanjutan. Enam sesi kegunaan bisa diambil dari kelompok yang sama. Pemilik menegaskan pilot memakai preview lokal dan Pro Rp47.000 per bulan. Gunakan kebijakan ini untuk penawaran ke 30 prospek.

Uji hambatan katalog lama secara langsung: minta calon seller membawa CSV yang memang mereka pakai, bukan menyusun data contoh untuk Catalove. Ukur apakah impor dan pemeriksaan daftar lebih cepat daripada input satu per satu. Untuk jasa custom, amati seller menghitung satu order nyata sebelum menawarkan mesin estimasi; jangan mengasumsikan satu formula bisa mewakili semua printer, florist, konveksi atau furniture.

## Pertanyaan terbuka

- Penyedia mana yang bisa mengaktifkan integrasi QRIS untuk merchant Catalove dan berapa biayanya?
- Berapa kuota produk dan media untuk katalog terbit?
- Apa bukti penggunaan berulang dan kesediaan membayar yang cukup untuk memperluas pilot?
