import assert from "node:assert";
import { buildWhatsAppMessage, buildWhatsAppUrl, buildQuickProductWhatsAppUrl, generateCartWhatsAppUrl } from "../src/lib/utils/whatsapp";
import { buildCataloveInquiryWhatsAppUrl } from "../src/lib/utils/catalove-whatsapp";
import {
  buildProductInquiryWhatsAppUrl,
  buildStoreContactWhatsAppUrl,
} from "../src/lib/utils/store-whatsapp";
import { OrderRequest } from "../src/types/bakery";

console.log("Running whatsapp-url.test.ts...");

const mockOrder: OrderRequest = {
  id: "ord-test-1",
  reference_code: "#CA-2610-0123456789abcdef0123456789abcdef",
  customer_name: "Sarah Wijaya",
  customer_whatsapp: "081234567890",
  requested_date: "2026-10-31",
  fulfillment_method: "pickup",
  cake_inscription: "Happy 25th Birthday Sarah",
  candle_count: 2,
  status: "pending",
  subtotal: 245000,
  items: [
    {
      id: "item-1",
      order_request_id: "ord-test-1",
      product_id: "prod-gen-1",
      product_name_snapshot: "Kemeja Linen",
      variant_name_snapshot: "M",
      unit_price_snapshot: 245000,
      quantity: 1,
      subtotal_snapshot: 245000,
    },
  ],
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

const message = buildWhatsAppMessage(mockOrder);
assert.ok(message.includes(`ID Permintaan: ${mockOrder.reference_code}`), "Message must contain ID Permintaan");
assert.ok(message.includes("Nama: Sarah Wijaya"), "Message must contain customer name");
assert.ok(message.includes("Produk: Kemeja Linen"), "Message must contain product name");
assert.ok(message.includes("Varian: M"), "Message must contain variant");
assert.ok(message.includes("Estimasi subtotal: Rp 245.000"), "Message must contain subtotal");
assert.ok(message.includes("Mohon konfirmasi"), "Message must contain confirmation request");

const url = buildWhatsAppUrl(mockOrder, "6281234567890");
assert.ok(url?.startsWith("https://wa.me/6281234567890?text="), "URL must format with wa.me and phone");
assert.equal(buildWhatsAppUrl(mockOrder, "", "Toko Klien"), null, "missing merchant phone must not use Catalove's phone");
assert.equal(buildQuickProductWhatsAppUrl({ storeName: "Toko Klien", whatsappNumber: "", productName: "Produk", price: 1 }), null);
assert.equal(generateCartWhatsAppUrl({ storeName: "Toko Klien", whatsappNumber: "", customerName: "A", customerPhone: "08123456789", deliveryType: "pickup", items: [], totalAmount: 0 }), null);

const genericInquiry = buildCataloveInquiryWhatsAppUrl("+62 859-4668-9168");
assert.ok(genericInquiry.startsWith("https://wa.me/6285946689168?text="), "Inquiry URL must use the configured phone digits");
assert.ok(decodeURIComponent(genericInquiry.split("?text=")[1]).includes("paket"), "Generic inquiry must ask about Catalove packages");
assert.ok(decodeURIComponent(genericInquiry.split("?text=")[1]).includes("biaya layanan server bersama"), "Inquiry must ask about the managed shared-hosting service fee");
assert.ok(decodeURIComponent(genericInquiry.split("?text=")[1]).includes("apakah layanan katalog produksi sudah tersedia"), "Inquiry must check whether production service is available");
assert.ok(decodeURIComponent(genericInquiry.split("?text=")[1]).includes("domain khusus"), "Inquiry must ask for custom domain cost");
assert.ok(decodeURIComponent(genericInquiry.split("?text=")[1]).includes("periode tagihan"), "Generic inquiry must ask for billing cadence");
assert.ok(decodeURIComponent(genericInquiry.split("?text=")[1]).includes("belum menyetujui biaya"), "Inquiry must not imply the buyer has agreed to charges");

const businessInquiry = buildCataloveInquiryWhatsAppUrl("628111222333", "business");
assert.ok(decodeURIComponent(businessInquiry.split("?text=")[1]).includes("Business"), "Business inquiry must name the selected package");
assert.ok(decodeURIComponent(businessInquiry.split("?text=")[1]).includes("Rp299rb"), "Business inquiry must include its starting price");

const storeContact = buildStoreContactWhatsAppUrl("+62 812-3456-7890", "Toko Bunga Melati");
assert.ok(storeContact?.startsWith("https://wa.me/6281234567890?text="), "Store contact must use the merchant's own WhatsApp number");
assert.ok(decodeURIComponent(storeContact!.split("?text=")[1]).includes("Toko Bunga Melati"), "Store contact message must identify the merchant");
assert.equal(buildStoreContactWhatsAppUrl("", "Toko Bunga Melati"), null, "Missing merchant contact must not fall back to Catalove's WhatsApp");
assert.equal(buildStoreContactWhatsAppUrl("123", "Toko Bunga Melati"), null, "Invalid merchant number must not create a broken WhatsApp link");
assert.ok(buildStoreContactWhatsAppUrl("0812-3456-7890", "Toko Bunga Melati")?.startsWith("https://wa.me/6281234567890?text="), "Indonesian local phone numbers must be normalized to country code 62");

const personalizedCartUrl = generateCartWhatsAppUrl({
  storeName: "Studio Buket",
  whatsappNumber: "081234567890",
  items: [
    { name: "Buket Bunga", variantName: "Medium", notes: "Kartu: Untuk Ibu", quantity: 1, subtotal: 85000 },
    { name: "Buket Bunga", variantName: "Medium", notes: "Kartu: Untuk Rani", quantity: 1, subtotal: 85000 },
  ],
  totalAmount: 170000,
});
const personalizedCartMessage = decodeURIComponent(personalizedCartUrl!.split("?text=")[1]);
assert.equal(personalizedCartMessage.match(/Buket Bunga \(Medium\)/g)?.length, 2, "same product and variant with separate custom answers remain two cart lines");
assert.ok(personalizedCartMessage.includes("Kartu: Untuk Ibu") && personalizedCartMessage.includes("Kartu: Untuk Rani"), "both line-specific answers reach the seller's WhatsApp draft");

const enterpriseInquiry = buildCataloveInquiryWhatsAppUrl("628111222333", "enterprise");
assert.ok(decodeURIComponent(enterpriseInquiry.split("?text=")[1]).includes("Enterprise"), "Enterprise inquiry must name the selected package");
assert.ok(decodeURIComponent(enterpriseInquiry.split("?text=")[1]).includes("Rp799rb"), "Enterprise inquiry must include its starting price");

// Product-aware buyer handoff builder tests
assert.equal(
  buildProductInquiryWhatsAppUrl({
    phoneNumber: "",
    storeName: "Toko Melati",
    productName: "Buket Mawar",
  }),
  null,
  "Product handoff returns null when seller WhatsApp number is missing"
);
assert.equal(
  buildProductInquiryWhatsAppUrl({
    phoneNumber: "081234567890",
    storeName: "Toko Melati",
    productName: "   ",
  }),
  null,
  "Product handoff returns null when product name is blank"
);

const preorderProductUrl = buildProductInquiryWhatsAppUrl({
  phoneNumber: "0812-3456-7890",
  storeName: "Toko Kue Ibu",
  productName: "Spikoe Kenari Kuno",
  orderPath: "preorder_calendar",
  variantName: "Loyang 22cm",
  quantity: 2,
  requestedDate: "2026-12-20",
  fulfillmentMethod: "delivery",
  priceLabel: "Rp 360.000",
  notes: "Tolong tulis ucapan: Selamat Ulang Tahun!",
  customAnswers: [
    { label: "Warna Pita", value: "Emas" },
    { label: "Kosong", value: "   " },
  ],
});
assert.ok(preorderProductUrl?.startsWith("https://wa.me/6281234567890?text="), "Preorder product handoff encodes valid normalized phone");
const preorderMsg = decodeURIComponent(preorderProductUrl!.split("?text=")[1]);
assert.ok(preorderMsg.includes("Toko Kue Ibu"));
assert.ok(preorderMsg.includes("Spikoe Kenari Kuno"));
assert.ok(preorderMsg.includes("Loyang 22cm"));
assert.ok(preorderMsg.includes("Jumlah: 2"));
assert.ok(preorderMsg.includes("2026-12-20"));
assert.ok(preorderMsg.includes("Kurir Instan"));
assert.ok(preorderMsg.includes("Warna Pita: Emas"));
assert.ok(!preorderMsg.includes("Kosong:"), "Blank custom answers are omitted");
assert.ok(
  !/terpesan|terkonfirmasi|sudah dibayar|sudah diterima/i.test(preorderMsg),
  "Product handoff never claims booked/paid/confirmed status before seller reply"
);

const inquiryProductUrl = buildProductInquiryWhatsAppUrl({
  phoneNumber: "+6281234567890",
  storeName: "Studio Florist",
  productName: "Standing Flower Custom",
  orderPath: "inquiry_only",
  notes: "Acara pembukaan toko",
});
const inquiryMsg = decodeURIComponent(inquiryProductUrl!.split("?text=")[1]);
assert.ok(inquiryMsg.includes("penawaran") || inquiryMsg.includes("berkonsultasi"), "Inquiry path asks for consultation/quote");
assert.ok(!inquiryMsg.includes("Jumlah:"), "Inquiry-only path omits quantity when not ordering fixed units");

const configuredQuoteUrl = buildProductInquiryWhatsAppUrl({
  phoneNumber: "081234567890",
  storeName: "Sablon Lokal",
  productName: "Kaos event",
  orderPath: "inquiry_only",
  priceLabel: "Rp10.500.000 (perkiraan); DP perkiraan Rp5.250.000",
  customAnswers: [
    { label: "Bahan", value: "Combed 24s" },
    { label: "Jumlah (pcs)", value: "150" },
    { label: "Versi aturan estimasi", value: "v2" },
  ],
});
const configuredQuoteMessage = decodeURIComponent(configuredQuoteUrl!.split("?text=")[1]);
assert.ok(configuredQuoteMessage.includes("Rp10.500.000 (perkiraan)"), "Quote handoff contains the same provisional estimate");
assert.ok(configuredQuoteMessage.includes("DP perkiraan Rp5.250.000"), "Quote handoff contains only the configured deposit estimate");
assert.ok(configuredQuoteMessage.includes("Jumlah (pcs): 150"), "Quote handoff includes requested quantity");
assert.ok(configuredQuoteMessage.includes("Versi aturan estimasi: v2"), "Quote handoff identifies the price rule version");
assert.ok(configuredQuoteMessage.includes("Mohon konfirmasi"), "Seller confirmation remains necessary");

const longNotesUrl = buildProductInquiryWhatsAppUrl({
  phoneNumber: "081234567890",
  storeName: "Toko Panjang",
  productName: "Hampers Eksklusif",
  variantName: "Paket B",
  quantity: 3,
  notes: "Catatan sangat panjang ".repeat(150),
});
const longMsg = decodeURIComponent(longNotesUrl!.split("?text=")[1]);
assert.ok(longMsg.length <= 1600, "Product inquiry message stays within safe URL length cap");
assert.ok(longMsg.includes("Hampers Eksklusif") && longMsg.includes("Paket B") && longMsg.includes("Jumlah: 3"), "Core product details are preserved when long notes are truncated");

assert.equal(buildProductInquiryWhatsAppUrl({
  phoneNumber: "081234567890",
  storeName: "Toko Panjang",
  productName: "Hampers Eksklusif",
  availabilityMode: "unavailable",
}), null, "unavailable products cannot open an order WhatsApp draft");

console.log("✅ All WhatsApp URL tests passed!");
