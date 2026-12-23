import assert from "node:assert/strict";
import {
  createCatalogDocumentFromLegacyTheme,
  hydrateThemeFromCatalogDocument,
  parseCatalogDocument,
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
assert.equal(saved.catalog_document?.version, 1);
const hydrated = hydrateThemeFromCatalogDocument(
  { ...legacy, canvas_draft_order: ["cta"], catalog_document: document },
  ["hero"],
);
assert.deepEqual(hydrated.canvas_draft_order, ["hero", "feed", "custom_content"]);
assert.deepEqual(hydrated.hidden_sections, ["feed"]);
assert.equal(hydrated.section_configs?.hero?.title, "Etalase A");

assert.equal(parseCatalogDocument({ version: 2, sections: [] }), null);
assert.equal(
  parseCatalogDocument({ version: 1, sections: [{ id: "bad", type: "not-a-section", visible: true, config: {} }] }),
  null,
);
console.log("✅ Versioned catalog documents migrate legacy order/config safely and keep stable section/block IDs");
