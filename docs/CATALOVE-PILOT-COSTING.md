# Catalove pilot: lembar hitung biaya

Diperbarui: 6 Desember 2026

Gunakan lembar ini sebelum menetapkan biaya layanan bulanan Business/Enterprise. Jangan mengisi angka dari perkiraan provider saja: catat tagihan aktual, pemakaian, dan waktu kerja selama pilot internal. Belum ada harga hosting final yang boleh dijanjikan.

## Keputusan singkat untuk Catalove

- **Posisi sekarang:** preview saja. Supabase Catalove masih Free, pendaftaran umum dan pesanan sungguhan ditutup, dan belum ada tagihan produksi Cloud Run. Jangan minta pembayaran hosting atau menerima data pembeli.
- **Batas foto preview:** batas bersama 750 MiB dibagi seluruh katalog. Paket Free memberi batas 100 MiB per katalog, jadi ruang saat ini cukup untuk paling banyak **7 katalog yang masing-masing memakai kuota penuh**; katalog berikutnya hanya mendapat sisa kapasitas. Ini hitungan penyimpanan saja, bukan target jumlah akun atau jaminan trafik.
- **Saat produksi:** Catalove membayar satu database Supabase Pro bersama (patokan mulai US$25/bulan), lalu Cloud Run, internet egress, domain/email, pemakaian foto, pajak, dan pekerjaan operasi sesuai penggunaan. Pembeli tidak membayar provider langsung. Jika ada biaya bulanan ke pembeli, itu harga layanan Catalove yang disepakati tertulis; bukan tagihan provider yang diteruskan otomatis dan bukan US$25 per katalog.
- **Harga yang ditampilkan:** Rp299rb Business dan Rp799rb Enterprise adalah harga mulai untuk setup satu kali. Keduanya tidak membiayai hosting selamanya. Nominal bulanan baru dicantumkan setelah pemakaian diukur dan disetujui sebelum layanan aktif.
- **Cara membiayai Free:** anggap pengguna Free sebagai subsidi yang dibayar dari anggaran Catalove dan pendapatan rutin paket berbayar. Iklan belum ada, jadi jangan masukkan iklan ke perhitungan atau janji layanan. Jika pendapatan/anggaran belum menutup biaya bersama, jaga signup tetap tertutup.

Jangan memakai angka teoritis kapasitas storage sebagai kuota pemasaran. Trafik foto, biaya jaringan, kapasitas database, dan waktu bantuan dapat membatasi jumlah pengguna lebih cepat daripada ruang simpan. Tetapkan batas signup dan biaya subsidi setelah ada pemakaian produksi yang bisa diukur.

## Patokan resmi saat ini

- Supabase Pro mulai **US$25/bulan** untuk satu project pertama. Kredit compute US$10/bulan menutup satu instance Micro pada harga daftar saat ini; jadi anggaran dasar satu project adalah sekitar US$25, bukan US$35. Paket juga mencakup backup harian 7 hari, 8 GB disk, 250 GB egress, dan 100 GB file storage. Compute yang lebih besar/project tambahan, pajak, penggunaan di atas kuota, dan add-on dapat menambah tagihan.
- Supabase Pro Spend Cap melindungi kuota tertentu seperti egress dan storage, tetapi **tidak mencakup compute**. Kalau compute dinaikkan dari Micro atau project tambahan berjalan, biaya compute tetap muncul. Supabase Free tidak ditagih, tetapi bukan layanan produksi dengan backup.
- Cloud Run Jakarta mengenakan biaya berbasis pemakaian dan masuk Tier 2. Kuota gratis request-based memakai tarif `us-central1`, sedangkan data keluar internet dikenai tarif jaringan regional tersendiri. Konfigurasi Catalove mulai dari nol instance dan maksimum tiga, tetapi batas instance bukan hard cap biaya. Spend cap Google Cloud dapat menghentikan Cloud Run jika akun memenuhi syarat; cap berlaku hanya untuk Cloud Run, reporting tidak instan, dan overage dari jeda pelaporan tetap bisa ditagih. Karena itu, “Cloud Run gratis” bukan asumsi aman untuk seluruh tagihan.
- Artifact Registry memiliki kuota penyimpanan gratis 0,5 GiB per billing account; storage lebih dan transfer keluar bisa berbiaya.
- Batas upload foto global Catalove saat preview adalah **750 MiB** agar bucket Supabase Free tidak habis diam-diam. Batas ini menghentikan upload baru saat penuh; ia tidak menghapus media lama dan tidak membatasi biaya egress saat foto yang sudah ada dibuka. Naikkan batas hanya sesudah meng-upgrade Supabase, menghitung penggunaan, dan menetapkan batas rugi bulanan.

## Contoh hitungan awal Cloud Run Jakarta

Konfigurasi Cloud Build saat ini meminta 1 vCPU, 1 GiB RAM, request-based billing (default), min 0 instance, concurrency 40, dan maksimum 3 instance. Request-based billing dan min 0 menghindari biaya instance yang menganggur ketika layanan sepi; layanan tetap bisa dikenai biaya saat start/shutdown, saat menerima request, dan untuk data keluar. Batas 3 instance mengurangi skala maksimum, tetapi bukan batas rupiah yang keras.

| Bagian biaya | Patokan untuk merencanakan |
|---|---|
| Supabase produksi bersama | **US$25/bulan** sebagai baseline Pro dengan satu Micro yang tertutup compute credit. Ini pos tetap utama. |
| Cloud Run, trafik rendah | Bisa sangat rendah saat skala nol dan berada dalam free tier, tetapi Jakarta termasuk Tier 2. Free tier dihitung sebagai kredit berdasarkan harga Tier 1, jadi jangan menjanjikan Cloud Run selalu gratis. |
| Cloud Run, ilustrasi hitung | Pada harga Tier 1, 1 juta request × 0,4 detik × 1 vCPU/1 GiB secara serial menghasilkan kira-kira **US$5,38** setelah free-tier yang masih tersedia. Ini contoh matematis, bukan tagihan Catalove: setelan concurrency 40 bisa menurunkan instance-seconds ketika request bertumpuk, sedangkan harga Jakarta Tier 2 dan waktu start/shutdown bisa menaikkan biaya. Gunakan billable instance time dari pilot sebagai angka sebenarnya. |
| Data keluar dari Cloud Run Jakarta ke pengguna Indonesia | Tarif Premium internet egress saat dicek sekitar **US$0,19/GiB** untuk 0–1.024 GiB pertama per bulan. Contoh 100 GiB respons halaman/API sekitar **US$19** sebelum memperhitungkan pengaturan lain. Ini alasan ukur byte keluar, bukan hanya jumlah request. |
| Foto dan data Supabase Pro | Pro menyertakan 250 GB uncached egress + 250 GB cached egress dan 100 GB file storage. Sesudah kuota, patokan saat dicek US$0,09/GB uncached, US$0,03/GB cached, dan US$0,0213/GB storage per bulan. Batas 750 MiB saat ini hanya untuk preview Free; jangan langsung menaikkannya ke kuota Pro. |

Jadi angka perencanaan awal yang masuk akal adalah **sekitar US$25/bulan tetap untuk Supabase**, lalu tambah Cloud Run dan jaringan sesuai pemakaian aktual. Jika biaya bulanan tetap harus dibatasi sebelum klien pertama, opsi teraman adalah tetap preview dan tidak meng-upgrade project atau menjanjikan uptime; Pro baru diaktifkan setelah ada anggaran operasional yang dialokasikan Catalove atau komitmen pilot tertulis yang menutup biayanya. Jangan menambah load balancer/Cloud Armor hanya untuk terlihat siap: proteksi edge itu membawa pos biaya dan perlu dihitung terpisah. Pasang alert, batas instance, bucket kuota, dan prosedur mematikan layanan; alert bukan spend cap.

### Keputusan harga untuk calon pembeli

- **Rp299rb / Rp799rb hanya setup satu kali.** Jangan memakai uang setup untuk menjanjikan server berjalan seterusnya.
- Pada kurs referensi saat ini, satu setup Business Rp299rb bahkan belum menutup satu bulan biaya database dasar sekitar Rp461rb. Dua setup Business menghasilkan Rp598rb bruto, hanya Rp137.225 di atas biaya database itu sebelum biaya kerja setup, Cloud Run, transfer data, pajak, dukungan, atau subsidi Free. Satu setup Enterprise Rp799rb menutup lebih dari satu bulan database dasar secara aritmetis, tetapi tetap pemasukan satu kali dan perlu membayar waktu pengerjaan.
- Jika baru ada satu klien berbayar, biaya dasar Supabase saja setara kira-kira **Rp461 ribu/bulan** dengan kurs tengah BI terbaru yang tersedia; biaya Cloud Run, egress, domain, support, pajak, dan Free yang disubsidi masih di luar itu. Kurs kartu/bank dapat berbeda. Jadi tarif bulanan rendah hanya mungkin jika Catalove sengaja menanggung selisihnya dengan anggaran yang dibatasi.
- Pembagian aritmetis biaya dasar Supabase per katalog turun ke sekitar Rp92.155/bulan pada 5 klien, Rp46.078 pada 10, dan Rp18.431 pada 25 klien. Angka itu tetap **belum** harga paket; tambahkan semua biaya variabel dan kerja operasi, lalu sisihkan cadangan.
- Sampai jumlah klien dan tagihan nyata diketahui, pertahankan demo gratis dengan batas yang jelas, tampung minat lewat WhatsApp, dan jangan minta pembayaran produksi. Iklan belum ada dan tidak dihitung sebagai sumber penutup biaya.

### Cek kapasitas foto bersama

Jalankan sebagai operator di Supabase SQL Editor sebelum membuka upload untuk klien baru dan saat review bulanan. Query hanya menghasilkan total, tidak membaca nama file atau data pembeli:

```sql
select
  l.max_bytes as cap_bytes,
  coalesce(sum(case
    when o.metadata->>'size' ~ '^[0-9]{1,18}$' then (o.metadata->>'size')::bigint
    else 0
  end), 0) as used_bytes,
  round(100.0 * coalesce(sum(case
    when o.metadata->>'size' ~ '^[0-9]{1,18}$' then (o.metadata->>'size')::bigint
    else 0
  end), 0) / l.max_bytes, 1) as used_percent,
  count(o.name) as uploaded_objects
from public.catalove_platform_limits l
left join storage.objects o on o.bucket_id = 'catalove-product-images'
where l.limit_key = 'total_image_bytes'
group by l.max_bytes;
```

Nilai awal 750 MiB khusus project Free. Setelah upgrade ke Pro, jangan menaikkan batas secara otomatis menjadi seluruh kuota provider; ukur pemakaian, sisakan ruang untuk objek non-katalog, lalu ubah hanya bila disetujui Catalove:

```sql
update public.catalove_platform_limits
set max_bytes = 90::bigint * 1024 * 1024 * 1024, updated_at = now()
where limit_key = 'total_image_bytes';
```

Contoh 90 GiB hanya cocok bila kapasitas file project berbayar setidaknya sebesar itu dan pemantauan egress/biaya aktif. Mengubah batas tidak mengubah paket, menghentikan egress, atau menjadi hard cap seluruh tagihan.

Jadi angka minimum yang bisa dipakai untuk **merencanakan satu project produksi bersama** saat ini adalah sekitar **US$25/bulan** untuk Supabase Pro + satu Micro compute yang tertutup kredit. BI terakhir memperbarui kurs pada 4 Desember 2026: USD jual Rp18.523,15 dan beli Rp18.338,85; nilai tengahnya Rp18.431/USD. Dengan patokan itu, US$25 kira-kira **Rp460.775/bulan** sebelum pajak/biaya pembayaran. Kurs kartu/bank dapat berbeda. Angka ini bukan total stack: Cloud Run, data keluar, Artifact Registry, domain/email, overage, dan waktu operasi belum dihitung. Katalog kedua di database yang sama tidak menggandakan biaya tetap Supabase; project database kedua bisa menambah compute. Ini biaya Catalove, bukan tarif per klien. Jangan tetapkan harga layanan IDR sebelum provider bill dan biaya kerja terlihat.

Gambaran pembagian *biaya Supabase saja* sebelum pemakaian tambahan:

| Katalog berbayar yang ikut menutup biaya dasar | Alokasi Supabase per katalog / bulan |
|---:|---:|
| 1 | US$25.00 |
| 5 | US$5.00 |
| 10 | US$2.50 |
| 25 | US$1.00 |

Dengan patokan Rp460.775, pembagian biaya dasar database yang sama adalah sekitar Rp460.775 per katalog jika hanya ada 1 pelanggan berbayar, Rp92.155 pada 5 pelanggan, Rp46.078 pada 10 pelanggan, atau Rp18.431 pada 25 pelanggan. **Ini bukan tarif hosting klien**: belum termasuk Cloud Run, transfer gambar, domain, support, pajak, atau subsidi Free. Ini menunjukkan kenapa biaya berulang baru bisa dihitung setelah jumlah katalog berbayar dan konsumsi Free diketahui.

Ini hanya pembagian aritmetis untuk melihat skala, **bukan biaya layanan yang sebaiknya dijual**. Tagihan Cloud Run, penyimpanan/transfer foto, kapasitas yang dipakai pengguna gratis, pajak, cadangan dan waktu support masih harus dibagi atau ditanggung Catalove. Kalau belum ada pelanggan berbayar, Catalove yang menanggung seluruh biaya tetap; batasi jumlah akun dan media preview agar subsidinya terukur.

Sumber resmi, dicek 6 Desember 2026 (kurs BI terakhir tersedia 4 Desember): [Supabase pricing dan compute credits](https://supabase.com/pricing), [Supabase egress](https://supabase.com/docs/guides/platform/manage-your-usage/egress), [Supabase biaya compute](https://supabase.com/docs/guides/platform/manage-your-usage/compute), [Supabase Spend Cap dan kontrol biaya](https://supabase.com/docs/guides/platform/cost-control), [Cloud Run pricing dan free tier](https://cloud.google.com/run/pricing), [Cloud Run optimasi biaya, region tier, dan autoscale](https://docs.cloud.google.com/run/docs/tips/services-cost-optimization), [Google Cloud internet egress](https://cloud.google.com/vpc/network-pricing), [Google Cloud spend caps](https://docs.cloud.google.com/billing/docs/how-to/budgets-spend-caps), [Artifact Registry pricing](https://cloud.google.com/artifact-registry/pricing), [Kurs Transaksi Bank Indonesia](https://www.bi.go.id/en/statistik/informasi-kurs/transaksi-bi/transaksi-bi/Default.aspx).

## 1. Catat biaya per bulan

| Komponen | Biaya bulan ini (Rp) | Cara mencatat |
|---|---:|---|
| Supabase produksi | … | Paket, pajak, egress, storage, backup, overage |
| Cloud Run | … | Compute dan network/egress Jakarta |
| Artifact Registry dan build | … | Image tersimpan, build bila berbayar |
| Foto/media | … | Storage, transformasi, delivery/egress |
| Domain dan email/layanan pendukung | … | Pisahkan domain per klien jika memang khusus |
| Waktu operasi Catalove | … | Jam kerja × nilai waktu internal yang ditetapkan |
| Cadangan operasional | … | Nilai atau persentase yang dipilih, tulis alasannya |
| **Total biaya bulanan** | **…** | Jumlah seluruh biaya di atas |

Pisahkan biaya setup satu kali (kurasi, input produk, desain, revisi, onboarding) dari biaya rutin layanan. Jangan masukkan domain khusus satu klien ke biaya bersama jika biaya itu dapat ditagihkan langsung ke pemilik domain.
Untuk hitung harga, tandai setiap biaya sebagai **pool bersama** (termasuk biaya Free yang disubsidi), **biaya langsung per katalog berbayar**, atau **biaya setup satu kali**. Biaya langsung per katalog jangan dimasukkan lagi ke pool bersama agar tidak terhitung dua kali.

## 2. Hitung batas harga layanan bersama

Isi setelah ada minimal satu periode tagihan nyata dan ukuran pemakaian yang mewakili katalog pilot:

- Total biaya bulanan Catalove: **Rp…**
- Pool biaya bersama bulanan, termasuk pemakaian Free dan operasi umum: **Rp…**
- Jumlah katalog berbayar aktif yang ikut memakai stack: **…**
- Jumlah katalog Free yang disubsidi: **…**
- Biaya langsung rata-rata per katalog berbayar (jika terukur): **Rp…**
- Batas produk/foto/storage/traffic yang disertakan per katalog: **…**
- Cadangan pemakaian/support per katalog: **Rp…**
- Target gross margin sebelum pajak: **…%**

Rumus pemeriksaan awal:

```text
alokasi biaya bersama per katalog berbayar
  = pool biaya bersama bulanan
    / jumlah katalog berbayar aktif

biaya penuh per katalog berbayar
  = alokasi biaya bersama
    + biaya langsung katalog itu
    + cadangan pemakaian/support

harga minimum sebelum pajak untuk target gross margin
  = biaya penuh per katalog / (1 - target gross margin)

jumlah katalog berbayar untuk impas bulanan
  = pool biaya bersama bulanan
    / (pendapatan bersih bulanan per katalog berbayar
       - biaya langsung per katalog berbayar)
```

Contoh cara membaca margin: biaya penuh Rp100.000 dengan target gross margin 20% memberi harga minimum Rp125.000 sebelum pajak (`100.000 / (1 - 0,20)`), bukan Rp120.000. Gross margin bukan markup. Jika pendapatan bersih per katalog tidak lebih besar daripada biaya langsungnya, jumlah katalog untuk impas belum dapat dicapai dengan harga tersebut.

Rumus ini alat keputusan internal, bukan harga otomatis. Pool bersama harus sudah memasukkan konsumsi Free dan kerja operasi supaya subsidi Free tidak hilang dari hitungan; biaya langsung tenant berbayar dicatat satu kali saja. Uji beberapa jumlah pelanggan; jangan mengandalkan pendapatan iklan yang belum ada. Perlakukan pajak sesuai status dan kewajiban usaha yang sudah diverifikasi.

## 3. Rekam pemakaian dan tetapkan batas

Untuk tiap bulan, simpan tanggal, jumlah katalog aktif, produk/foto per katalog, storage, egress/traffic, biaya provider, jumlah upload gagal, tiket bantuan, dan jam support. Catat apakah biaya naik karena satu katalog tertentu. Tetapkan ambang notifikasi sebelum kuota tercapai dan cara menawarkan upgrade atau ekspor tanpa menghapus konten diam-diam.

Sebelum membuka pilot berbayar, tetapkan dan dokumentasikan:

- angka hosting/operasi bulanan dan periode tagihannya;
- apa saja yang termasuk dan batas pemakaian setiap katalog;
- perlakuan saat batas terlampaui, gangguan provider, atau pembayaran terlambat;
- backup, retensi, support, ekspor, penghentian dan penghapusan data yang benar-benar tersedia;
- biaya setup, domain dan pekerjaan tambahan secara terpisah.

Masukkan semua nominal dan periode ke [template penawaran](CATALOVE-QUOTE-TEMPLATE.md). Jika salah satu belum dapat diisi, kirim permintaan kebutuhan saja—jangan kirim penawaran pembayaran atau mulai menampung order produksi.

## Status saat ini

Belum ada tagihan produksi Cloud Run maupun pengukuran trafik klien yang dapat menjadi dasar tarif bulanan. Supabase Catalove masih Free. Karena itu biaya layanan rutin belum ditetapkan dan layanan katalog klien belum siap dijual/dipublikasikan untuk order sungguhan. Lihat [model jual dan hosting](SELLING-CATALOVE.md) dan [checklist kesiapan operasional](COMMERCIAL-OPERATIONS.md).
