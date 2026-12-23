import type { CanvasSectionId } from "@/types/catalove";

export interface CanvasSectionDefinition {
  id: CanvasSectionId;
  title: string;
  desc: string;
  tenantAllowed: boolean;
  multiplicity: "singleton";
}

/** Single source for Canvas addability, labels, and per-store availability. */
export const CANVAS_SECTION_REGISTRY: Record<CanvasSectionId, CanvasSectionDefinition> = {
  hero: { id: "hero", title: "Hero", desc: "Banner pembuka, tipografi & tombol aksi", tenantAllowed: true, multiplicity: "singleton" },
  feed: { id: "feed", title: "Katalog", desc: "Grid/Waterfall/Snap + editor produk", tenantAllowed: true, multiplicity: "singleton" },
  featured_split: { id: "featured_split", title: "Sorotan", desc: "Foto besar 1 produk + detail cepat", tenantAllowed: true, multiplicity: "singleton" },
  collection_index: { id: "collection_index", title: "Daftar Harga", desc: "Indeks tipografi nama & harga", tenantAllowed: true, multiplicity: "singleton" },
  statement_banner: { id: "statement_banner", title: "Pernyataan", desc: "Teks besar penegas konsep brand", tenantAllowed: true, multiplicity: "singleton" },
  lookbook: { id: "lookbook", title: "Lookbook", desc: "Kartu visual bertumpuk interaktif", tenantAllowed: true, multiplicity: "singleton" },
  showcase: { id: "showcase", title: "Showcase", desc: "Foto penuh melebar saat di-scroll", tenantAllowed: true, multiplicity: "singleton" },
  carousel: { id: "carousel", title: "Galeri", desc: "Carousel putar koleksi produk", tenantAllowed: true, multiplicity: "singleton" },
  process_steps: { id: "process_steps", title: "Alur", desc: "Langkah order 01-03 yang jelas", tenantAllowed: true, multiplicity: "singleton" },
  feature_comparison: { id: "feature_comparison", title: "Keunggulan", desc: "Checklist nilai tambah brand", tenantAllowed: true, multiplicity: "singleton" },
  sponsor_slot: { id: "sponsor_slot", title: "Sponsor", desc: "Banner promo atau tautan luar", tenantAllowed: true, multiplicity: "singleton" },
  faq_minimal: { id: "faq_minimal", title: "FAQ", desc: "Pertanyaan & jawaban ringkas", tenantAllowed: true, multiplicity: "singleton" },
  pricing: { id: "pricing", title: "Paket", desc: "Gratis, Business, dan Enterprise", tenantAllowed: false, multiplicity: "singleton" },
  cta: { id: "cta", title: "Ajakan", desc: "Banner split + tautan WhatsApp", tenantAllowed: true, multiplicity: "singleton" },
  custom_content: { id: "custom_content", title: "Kustom", desc: "Blok teks, foto, dan tombol", tenantAllowed: true, multiplicity: "singleton" },
};

export const ALL_CANVAS_SECTIONS = Object.values(CANVAS_SECTION_REGISTRY);
export const CANVAS_SECTION_IDS = Object.keys(CANVAS_SECTION_REGISTRY) as CanvasSectionId[];
export const CANVAS_SECTION_ID_SET = new Set<CanvasSectionId>(CANVAS_SECTION_IDS);

