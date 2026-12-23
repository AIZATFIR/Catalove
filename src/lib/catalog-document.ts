import { z } from "zod";
import type {
  CatalogDocument,
  CanvasSectionId,
  CatalogDocumentSection,
  CatalogDocumentTheme,
  CatalogDocumentV1,
  CatalogDocumentV2,
  ThemeConfig,
} from "@/types/catalove";

export const CANVAS_SECTION_IDS: readonly CanvasSectionId[] = [
  "hero",
  "feed",
  "featured_split",
  "collection_index",
  "statement_banner",
  "lookbook",
  "showcase",
  "carousel",
  "process_steps",
  "feature_comparison",
  "sponsor_slot",
  "faq_minimal",
  "pricing",
  "cta",
  "custom_content",
];

const sectionTypeSchema = z.enum(CANVAS_SECTION_IDS as [CanvasSectionId, ...CanvasSectionId[]]);

const blockSchema = z.discriminatedUnion("type", [
  z.object({ id: z.string().trim().min(1).max(100), type: z.literal("text"), title: z.string().max(200), text: z.string().max(6000) }).strict(),
  z.object({ id: z.string().trim().min(1).max(100), type: z.literal("image"), image_url: z.string().max(2048), alt: z.string().max(300) }).strict(),
  z.object({ id: z.string().trim().min(1).max(100), type: z.literal("divider") }).strict(),
  z.object({ id: z.string().trim().min(1).max(100), type: z.literal("button"), label: z.string().max(160), url: z.string().max(2048) }).strict(),
]);

const sectionConfigSchema = z.object({
  title: z.string().max(200).optional(),
  subtitle: z.string().max(1000).optional(),
  eyebrow: z.string().max(160).optional(),
  cta_text: z.string().max(160).optional(),
  cta_url: z.string().max(2048).optional(),
  image_url: z.string().max(2048).optional(),
  tone: z.enum(["default", "surface", "accent", "ink"]).optional(),
  spacing: z.enum(["compact", "normal", "spacious"]).optional(),
  featured_product_id: z.string().max(160).optional(),
  faq_items: z.array(z.object({ q: z.string().max(500), a: z.string().max(4000) }).strict()).max(30).optional(),
  steps_items: z.array(z.object({ title: z.string().max(200), desc: z.string().max(2000) }).strict()).max(30).optional(),
  comparison_items: z.array(z.object({ label: z.string().max(200), detail: z.string().max(2000) }).strict()).max(30).optional(),
  content_blocks: z.array(blockSchema).max(80).optional(),
}).strict();

const documentSectionSchema = z.object({
  id: z.string().trim().min(1).max(120),
  type: sectionTypeSchema,
  visible: z.boolean(),
  config: sectionConfigSchema,
}).strict();

const documentSectionsSchema = z.array(documentSectionSchema).min(1).max(30);
const catalogDocumentV1Schema = z.object({
  version: z.literal(1),
  sections: documentSectionsSchema,
}).strict();
const catalogThemeSchema = z.object({
  font_heading: z.enum(["playfair", "cormorant", "outfit", "syne", "inter", "space_grotesk", "jakarta"]),
  font_body: z.enum(["jakarta", "inter", "outfit"]),
  color_theme: z.enum(["noir_gold", "warm_oat", "matcha_sage", "rose_velvet", "minimal_slate", "sunset_terracotta", "cyber_neo"]),
  card_style: z.enum(["modern_glass", "clean_flat", "bordered_clay", "minimal_mono"]),
  hero_style: z.enum(["split_dynamic", "split_reverse", "bento_grid", "minimal_center", "rotating_showcase"]),
  catalog_layout: z.enum(["pinterest_masonry", "tiktok_feed", "grid_2", "grid_3", "grid_4", "masonry"]).optional(),
  catalog_columns_desktop: z.union([z.literal(2), z.literal(3), z.literal(4)]),
  catalog_columns_mobile: z.union([z.literal(1), z.literal(2)]),
  heading_scale: z.enum(["sm", "md", "lg", "xl"]).optional(),
  body_scale: z.enum(["sm", "md", "lg"]).optional(),
  hero_align: z.enum(["left", "center"]).optional(),
  custom_colors: z.object({
    enabled: z.boolean(),
    accent: z.string().max(40),
    bg: z.string().max(40),
    surface: z.string().max(40),
    ink: z.string().max(40),
  }).strict().optional(),
}).strict();
const catalogDocumentV2Schema = z.object({
  version: z.literal(2),
  theme: catalogThemeSchema,
  sections: documentSectionsSchema,
}).strict();

function uniqueSections(sections: CatalogDocumentSection[]): CatalogDocumentSection[] {
  const seenIds = new Set<string>();
  const seenSingletons = new Set<CanvasSectionId>();
  return sections.filter((section) => {
    if (seenIds.has(section.id) || seenSingletons.has(section.type)) return false;
    seenIds.add(section.id);
    seenSingletons.add(section.type);
    return true;
  });
}

export function parseCatalogDocument(value: unknown): CatalogDocument | null {
  const parsedV2 = catalogDocumentV2Schema.safeParse(value);
  if (parsedV2.success) {
    const sections = uniqueSections(parsedV2.data.sections as CatalogDocumentSection[]);
    return sections.length ? { ...parsedV2.data, sections } as CatalogDocumentV2 : null;
  }
  const parsedV1 = catalogDocumentV1Schema.safeParse(value);
  if (!parsedV1.success) return null;
  const sections = uniqueSections(parsedV1.data.sections as CatalogDocumentSection[]);
  return sections.length ? { ...parsedV1.data, sections } as CatalogDocumentV1 : null;
}

function uniqueKnownSections(values: unknown): CanvasSectionId[] {
  if (!Array.isArray(values)) return [];
  const valid = new Set(CANVAS_SECTION_IDS);
  return [...new Set(values.filter((value): value is CanvasSectionId =>
    typeof value === "string" && valid.has(value as CanvasSectionId),
  ))];
}

export function createCatalogDocumentFromLegacyTheme(
  theme: ThemeConfig,
  fallback: readonly CanvasSectionId[],
): CatalogDocumentV2 {
  const order = uniqueKnownSections(
    theme.canvas_draft_order?.length
      ? theme.canvas_draft_order
      : theme.section_order?.length
        ? theme.section_order
        : fallback,
  );
  const hidden = new Set(uniqueKnownSections(theme.hidden_sections));
  const allTypes = [...order, ...[...hidden].filter((id) => !order.includes(id))];
  const sections = (allTypes.length ? allTypes : uniqueKnownSections(fallback)).map((type) => {
    const configResult = sectionConfigSchema.safeParse(theme.section_configs?.[type] || {});
    return {
      id: `section:${type}`,
      type,
      visible: !hidden.has(type),
      config: configResult.success ? configResult.data : {},
    } satisfies CatalogDocumentSection;
  });
  return { version: 2, theme: extractDocumentTheme(theme), sections };
}

function extractDocumentTheme(theme: ThemeConfig): CatalogDocumentTheme {
  return {
    font_heading: theme.font_heading,
    font_body: theme.font_body,
    color_theme: theme.color_theme,
    card_style: theme.card_style,
    hero_style: theme.hero_style,
    catalog_layout: theme.catalog_layout,
    catalog_columns_desktop: theme.catalog_columns_desktop,
    catalog_columns_mobile: theme.catalog_columns_mobile,
    heading_scale: theme.heading_scale,
    body_scale: theme.body_scale,
    hero_align: theme.hero_align,
    custom_colors: theme.custom_colors,
  };
}

export function themeWithCatalogDocumentFromLegacy(
  theme: ThemeConfig,
  fallback: readonly CanvasSectionId[],
): ThemeConfig {
  return {
    ...theme,
    catalog_document: createCatalogDocumentFromLegacyTheme(theme, fallback),
  };
}

export function hydrateThemeFromCatalogDocument(
  theme: ThemeConfig,
  fallback: readonly CanvasSectionId[],
): ThemeConfig {
  const document = parseCatalogDocument(theme.catalog_document);
  if (!document) return themeWithCatalogDocumentFromLegacy(theme, fallback);

  const migratedDocument: CatalogDocumentV2 = document.version === 2
    ? document
    : { version: 2, theme: extractDocumentTheme(theme), sections: document.sections };
  const sectionConfigs = { ...(theme.section_configs || {}) };
  for (const section of migratedDocument.sections) {
    if (Object.keys(section.config).length) sectionConfigs[section.type] = section.config;
    else delete sectionConfigs[section.type];
  }
  const order = migratedDocument.sections.map((section) => section.type);
  return {
    ...theme,
    ...migratedDocument.theme,
    canvas_draft_order: order.length ? order : [...fallback],
    hidden_sections: migratedDocument.sections.filter((section) => !section.visible).map((section) => section.type),
    section_configs: sectionConfigs,
    catalog_document: migratedDocument,
  };
}
