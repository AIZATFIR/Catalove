import assert from "node:assert/strict";
import {
  createCatalogDocumentFromLegacyTheme,
  hydrateThemeFromCatalogDocument,
  inspectCatalogDocument,
  parseCatalogDocument,
  restoreCatalogSectionSnapshot,
  snapshotCatalogSections,
  themeWithCatalogDocumentFromLegacy,
} from "../src/lib/catalog-document";
import { DEFAULT_THEME_CONFIG } from "../src/lib/data/universal-presets";
import type { ThemeConfig } from "../src/types/catalove";

const legacy: ThemeConfig = {
  ...DEFAULT_THEME_CONFIG,
  canvas_draft_order: ["hero", "feed", "custom_content", "feed"],
  hidden_sections: ["feed"],
  section_configs: {
    hero: { title: "Etalase A" },
    custom_content: {
      content_blocks: [
        { id: "block-stable-7", type: "text" as const, title: "Cerita", text: "Dibuat di Bandung." },
      ],
    },
  },
};

const document = createCatalogDocumentFromLegacyTheme(legacy, ["hero"]);
assert.deepEqual(document.sections.map((section) => section.type), ["hero", "feed", "custom_content"]);
assert.deepEqual(document.sections.map((section) => section.id), [
  "section:hero",
  "section:feed",
  "section:custom_content",
]);
assert.equal(document.sections[1].visible, false);
assert.equal(document.sections[2].config.content_blocks?.[0]?.id, "block-stable-7");

const saved = themeWithCatalogDocumentFromLegacy(legacy, ["hero"]);
assert.equal(saved.catalog_document?.version, 2);
assert.equal(saved.catalog_document?.theme.color_theme, legacy.color_theme);
const hydrated = hydrateThemeFromCatalogDocument(
  { ...legacy, canvas_draft_order: ["cta"], catalog_document: document },
  ["hero"],
);
assert.deepEqual(hydrated.canvas_draft_order, ["hero", "feed", "custom_content"]);
assert.deepEqual(hydrated.hidden_sections, ["feed"]);
assert.equal(hydrated.section_configs?.hero?.title, "Etalase A");
assert.equal(hydrated.color_theme, document.theme.color_theme);

const migratedV1 = hydrateThemeFromCatalogDocument(
  { ...legacy, color_theme: "minimal_slate", catalog_document: { version: 1, sections: document.sections } },
  ["hero"],
);
assert.equal(migratedV1.catalog_document?.version, 2);
assert.equal(migratedV1.color_theme, "minimal_slate", "v1 migration keeps the legacy theme selection");

const sectionSnapshot = snapshotCatalogSections(saved, ["hero"]);
const changedCurrentTheme = themeWithCatalogDocumentFromLegacy({
  ...legacy,
  color_theme: "minimal_slate",
  canvas_draft_order: ["hero", "feed"],
  hidden_sections: [],
  section_configs: { hero: { title: "Baru" } },
}, ["hero"]);
const restoredSections = restoreCatalogSectionSnapshot(changedCurrentTheme, sectionSnapshot, ["hero"]);
assert.deepEqual(restoredSections.canvas_draft_order, ["hero", "feed", "custom_content"]);
assert.equal(restoredSections.section_configs?.hero?.title, "Etalase A");
assert.equal(restoredSections.color_theme, "minimal_slate", "undo restores section records without rolling back unrelated design changes");

assert.equal(parseCatalogDocument({ version: 3, sections: [] }), null);
assert.equal(
  inspectCatalogDocument({ version: 3, sections: [] }).issues[0]?.code,
  "invalid_document",
  "invalid persisted documents produce a safe recovery diagnostic"
);
assert.equal(
  parseCatalogDocument({ version: 2, theme: document.theme, sections: [{ id: "bad", type: "not-a-section", visible: true, config: {} }] }),
  null,
);
const duplicateRecovery = inspectCatalogDocument({
  ...document,
  sections: [document.sections[0], { ...document.sections[0], id: "another-id" }],
});
assert.equal(duplicateRecovery.document?.sections.length, 1);
assert.equal(duplicateRecovery.issues[0]?.code, "duplicate_section_type");
console.log("✅ Versioned catalog documents migrate legacy order/config safely and keep stable section/block IDs");
