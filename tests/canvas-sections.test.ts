import assert from "node:assert/strict";
import {
  DEFAULT_CANVAS_DRAFT_ORDER,
  addCanvasSection,
  createCanvasHistory,
  getAvailableCanvasSections,
  getHiddenCanvasSections,
  hasUnpublishedCanvasOrder,
  addCanvasSectionToTheme,
  moveCanvasSection,
  normalizeCanvasSections,
  pushCanvasHistory,
  recoverCanvasSectionOrder,
  redoCanvasHistory,
  removeCanvasSection,
  reorderCanvasSection,
  publishCanvasSectionOrder,
  undoCanvasHistory,
  updateCanvasSectionOrder,
  setCanvasSectionVisibility,
} from "../src/lib/canvas-sections";

assert.deepEqual(
  DEFAULT_CANVAS_DRAFT_ORDER,
  ["hero", "feed", "process_steps"],
  "new Canvas drafts start with a usable storefront and clear buyer flow"
);
import type { CanvasSectionId } from "../src/types/catalove";
import { DEFAULT_THEME_CONFIG } from "../src/lib/data/universal-presets";

const valid = new Set<CanvasSectionId>(["hero", "feed", "pricing"]);

assert.deepEqual(
  normalizeCanvasSections(["hero", "feed", "feed", "unknown" as CanvasSectionId], valid, ["hero"]),
  ["hero", "feed"],
  "normalization removes unknown and duplicate IDs"
);
assert.deepEqual(
  normalizeCanvasSections([], valid, ["hero", "feed"]),
  ["hero", "feed"],
  "empty order uses its fallback"
);
assert.deepEqual(
  normalizeCanvasSections(["hero", "feed", "pricing"], valid, ["hero"], ["feed"]),
  ["hero", "pricing"],
  "hidden sections are excluded"
);
assert.deepEqual(addCanvasSection(["hero", "feed"], "feed"), ["hero", "feed"]);
assert.deepEqual(addCanvasSection(["hero"], "pricing"), ["hero", "pricing"]);
assert.deepEqual(
  addCanvasSectionToTheme(
    {
      ...DEFAULT_THEME_CONFIG,
      canvas_draft_order: ["hero", "pricing"],
      hidden_sections: ["feed", "showcase"],
      hero_align: "center",
    },
    "feed",
    valid,
    ["hero"]
  ),
  {
    ...DEFAULT_THEME_CONFIG,
    canvas_draft_order: ["hero", "pricing", "feed"],
    hidden_sections: ["showcase"],
    hero_align: "center",
  },
  "adding from the latest theme preserves its current order and other settings while unhiding the added section"
);
assert.deepEqual(removeCanvasSection(["hero", "feed"], "hero"), ["feed"]);
assert.deepEqual(removeCanvasSection(["hero"], "hero"), ["hero"]);
assert.deepEqual(moveCanvasSection(["hero", "feed", "pricing"], "pricing", -1), ["hero", "pricing", "feed"]);
assert.deepEqual(moveCanvasSection(["hero", "feed"], "hero", -1), ["hero", "feed"]);

const afterAddingFeed = updateCanvasSectionOrder(
  { ...DEFAULT_THEME_CONFIG, canvas_draft_order: ["hero"] },
  "add",
  "feed",
  valid,
  ["hero"]
);
const afterAddingPricing = updateCanvasSectionOrder(
  afterAddingFeed,
  "add",
  "pricing",
  valid,
  ["hero"]
);
assert.deepEqual(
  afterAddingPricing.canvas_draft_order,
  ["hero", "feed", "pricing"],
  "consecutive edits use the latest saved draft instead of replacing an earlier section"
);
assert.deepEqual(
  afterAddingPricing.catalog_document?.version === 2
    ? afterAddingPricing.catalog_document.sections.map((section) => section.id)
    : [],
  ["section:hero", "section:feed", "section:pricing"],
  "add operations persist sections under stable IDs in the canonical document"
);
assert.deepEqual(
  updateCanvasSectionOrder(afterAddingPricing, "remove", "feed", valid, ["hero"])
    .canvas_draft_order,
  ["hero", "pricing"],
  "removing a section preserves the latest remaining draft sections"
);
assert.deepEqual(
  updateCanvasSectionOrder(afterAddingPricing, "move-up", "pricing", valid, ["hero"])
    .canvas_draft_order,
  ["hero", "pricing", "feed"],
  "reordering operates on the latest draft section list"
);

const visibilityBase = {
  ...DEFAULT_THEME_CONFIG,
  section_order: ["hero", "feed", "pricing"] as CanvasSectionId[],
  canvas_draft_order: ["hero", "feed", "pricing"] as CanvasSectionId[],
  hidden_sections: [] as CanvasSectionId[],
  section_configs: { feed: { title: "Koleksi" } },
};
const feedHidden = setCanvasSectionVisibility(visibilityBase, "feed", false, valid, ["hero"]);
assert.deepEqual(feedHidden.hidden_sections, ["feed"]);
assert.deepEqual(feedHidden.canvas_draft_order, ["hero", "feed", "pricing"]);
assert.equal(
  feedHidden.catalog_document?.version === 2
    ? feedHidden.catalog_document.sections.find((section) => section.id === "section:feed")?.visible
    : true,
  false,
  "hide operations update canonical document visibility"
);
assert.deepEqual(getHiddenCanvasSections(feedHidden, valid, ["hero"]), ["feed"]);
assert.deepEqual(normalizeCanvasSections(feedHidden.canvas_draft_order, valid, ["hero"], feedHidden.hidden_sections), ["hero", "pricing"]);
assert.equal(
  hasUnpublishedCanvasOrder(feedHidden, valid, ["hero"]),
  true,
  "hiding a published section is recognized as an unpublished change"
);

const hiddenReordered = updateCanvasSectionOrder(feedHidden, "move-up", "pricing", valid, ["hero"]);
assert.deepEqual(hiddenReordered.canvas_draft_order, ["pricing", "feed", "hero"]);
assert.deepEqual(hiddenReordered.hidden_sections, ["feed"]);
assert.deepEqual(hiddenReordered.section_configs, visibilityBase.section_configs);

const feedRestored = setCanvasSectionVisibility(hiddenReordered, "feed", true, valid, ["hero"]);
assert.deepEqual(feedRestored.hidden_sections, []);
assert.deepEqual(feedRestored.canvas_draft_order, ["pricing", "feed", "hero"]);
assert.deepEqual(
  setCanvasSectionVisibility({ ...DEFAULT_THEME_CONFIG, canvas_draft_order: ["hero"] }, "hero", false, valid, ["hero"]).hidden_sections,
  [],
  "the final visible section cannot be hidden"
);
assert.equal(
  hasUnpublishedCanvasOrder(
    { ...DEFAULT_THEME_CONFIG, section_order: ["hero"], canvas_draft_order: ["hero", "feed"] },
    valid,
    ["hero"]
  ),
  true,
  "newly added sections are clearly recognized as unpublished"
);
assert.equal(
  hasUnpublishedCanvasOrder(
    { ...DEFAULT_THEME_CONFIG, section_order: ["hero", "feed"], canvas_draft_order: ["hero", "feed"] },
    valid,
    ["hero"]
  ),
  false,
  "matching public and draft section orders need no publish warning"
);

assert.deepEqual(
  publishCanvasSectionOrder(afterAddingPricing, valid, ["hero"]),
  {
    ...afterAddingPricing,
    section_order: ["hero", "feed", "pricing"],
    hidden_sections: [],
  },
  "publishing applies the newest saved draft sections to the storefront order"
);

// Removing a section must preserve its section_configs and unrelated theme fields,
// and re-adding must make it available again with its saved configuration intact.
const withConfig = {
  ...DEFAULT_THEME_CONFIG,
  color_theme: "matcha_sage" as const,
  font_heading: "syne" as const,
  canvas_draft_order: ["hero", "feed", "pricing"] as CanvasSectionId[],
  section_configs: {
    feed: { title: "Koleksi Spesial", tone: "surface" as const },
  },
};
const afterRemovingFeed = updateCanvasSectionOrder(withConfig, "remove", "feed", valid, ["hero"]);
assert.deepEqual(afterRemovingFeed.canvas_draft_order, ["hero", "pricing"]);
assert.deepEqual(
  afterRemovingFeed.catalog_document?.version === 2
    ? afterRemovingFeed.catalog_document.sections.map((section) => section.type)
    : [],
  ["hero", "pricing"],
  "remove operations update canonical section records and leave re-addable legacy config intact"
);
assert.equal(afterRemovingFeed.color_theme, "matcha_sage");
assert.equal(afterRemovingFeed.font_heading, "syne");
assert.deepEqual(
  getAvailableCanvasSections(
    afterRemovingFeed.canvas_draft_order || [],
    [
      { id: "hero", title: "Hero" },
      { id: "feed", title: "Feed" },
      { id: "pricing", title: "Pricing" },
    ]
  ).map((s) => s.id),
  ["feed"],
  "removed section is immediately available to add again from registry"
);
const afterReaddingFeed = updateCanvasSectionOrder(afterRemovingFeed, "add", "feed", valid, ["hero"]);
assert.deepEqual(
  afterReaddingFeed.canvas_draft_order,
  ["hero", "pricing", "feed"],
  "re-added section appends cleanly after removal"
);
assert.deepEqual(
  afterReaddingFeed.section_configs?.feed,
  { title: "Koleksi Spesial", tone: "surface" },
  "re-adding preserves prior section_configs"
);
const secondRemoval = updateCanvasSectionOrder(afterReaddingFeed, "remove", "feed", valid, ["hero"]);
const secondReadd = updateCanvasSectionOrder(secondRemoval, "add", "feed", valid, ["hero"]);
assert.deepEqual(
  secondReadd.canvas_draft_order,
  ["hero", "pricing", "feed"],
  "repeated remove/add operations remain deterministic"
);

// Stable-ID reorder (drag drop or move target)
assert.deepEqual(
  reorderCanvasSection(["hero", "feed", "pricing"], "pricing", "hero"),
  ["pricing", "hero", "feed"],
  "reorderCanvasSection moves source ID to target ID position"
);

// Invalid/empty/duplicate legacy order recovery
assert.deepEqual(
  recoverCanvasSectionOrder(["hero", "hero", "nonexistent" as CanvasSectionId, "feed"], valid, ["hero"]),
  {
    sections: ["hero", "feed"],
    recovered: true,
    droppedIds: ["hero", "nonexistent"],
  },
  "recovery drops duplicate and unknown IDs while flagging recovery"
);
assert.deepEqual(
  recoverCanvasSectionOrder([], valid, ["hero"]),
  {
    sections: ["hero"],
    recovered: true,
    droppedIds: [],
  },
  "empty order falls back to default safely and flags recovery"
);
assert.deepEqual(
  recoverCanvasSectionOrder(["hero", "feed"], valid, ["hero"]),
  {
    sections: ["hero", "feed"],
    recovered: false,
    droppedIds: [],
  },
  "clean order reports recovered: false"
);

// Ephemeral session undo/redo history
let history = createCanvasHistory(["hero"] as CanvasSectionId[]);
history = pushCanvasHistory(history, ["hero", "feed"]);
history = pushCanvasHistory(history, ["hero", "feed", "pricing"]);
assert.deepEqual(history.present, ["hero", "feed", "pricing"]);
history = undoCanvasHistory(history);
assert.deepEqual(history.present, ["hero", "feed"], "undo restores previous section order");
history = undoCanvasHistory(history);
assert.deepEqual(history.present, ["hero"], "second undo restores initial order");
history = redoCanvasHistory(history);
assert.deepEqual(history.present, ["hero", "feed"], "redo restores undone change");

console.log("✅ All canvas section tests passed!");
