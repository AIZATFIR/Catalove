import { z } from "zod";
import type {
  CanvasSectionId,
  CatalogDocumentSection,
  CatalogDocumentV1,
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

const catalogDocumentSchema = z.object({
  version: z.literal(1),
  sections: z.array(documentSectionSchema).min(1).max(30),
}).strict();

export function parseCatalogDocument(value: unknown): CatalogDocumentV1 | null {
  const parsed = catalogDocumentSchema.safeParse(value);
  if (!parsed.success) return null;
  const seenIds = new Set<string>();
  const seenSingletons = new Set<CanvasSectionId>();
  const sections = parsed.data.sections.filter((section) => {
    if (seenIds.has(section.id) || seenSingletons.has(section.type)) return false;
    seenIds.add(section.id);
    seenSingletons.add(section.type);
    return true;
  });
  return sections.length
    ? { version: 1, sections: sections as CatalogDocumentSection[] }
    : null;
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
): CatalogDocumentV1 {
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
  return { version: 1, sections };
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

  const sectionConfigs = { ...(theme.section_configs || {}) };
  for (const section of document.sections) sectionConfigs[section.type] = section.config;
  const order = document.sections.map((section) => section.type);
  return {
    ...theme,
    canvas_draft_order: order.length ? order : [...fallback],
    hidden_sections: document.sections.filter((section) => !section.visible).map((section) => section.type),
    section_configs: sectionConfigs,
    catalog_document: document,
  };
}
