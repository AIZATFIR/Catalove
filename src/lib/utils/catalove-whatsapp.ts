export type CatalovePlan = "business" | "enterprise";

const STARTING_PRICES: Record<CatalovePlan, string> = {
  business: "Rp299rb",
  enterprise: "Rp799rb",
};

export function buildCataloveInquiryWhatsAppUrl(
  phoneNumber = "6285946689168",
  plan?: CatalovePlan
): string {
  const cleanPhone = phoneNumber.replace(/[^0-9]/g, "") || "6285946689168";
  const packageLine = plan
    ? `Saya tertarik dengan paket ${plan === "business" ? "Business" : "Enterprise"} (setup satu kali mulai ${STARTING_PRICES[plan]}).`
    : "Saya ingin tahu pilihan paket katalog Catalove.";
  const message = [
    "Halo Catalove,",
    packageLine,
    "Mohon info apakah layanan katalog produksi sudah tersedia. Jika belum, catat saya sebagai calon pengguna dan kabari saat siap. Jika sudah, kirim penawaran tertulis yang merinci pekerjaan, harga dan periode tagihan, biaya layanan server bersama, domain khusus opsional dan perpanjangannya, batas layanan, timeline, revisi, dukungan, serta cara berhenti atau ekspor data.",
    "Pesan ini hanya permintaan informasi. Saya belum menyetujui biaya, memesan layanan, atau meminta tagihan.",
  ].join("\n\n");

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}
