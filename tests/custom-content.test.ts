import assert from "node:assert/strict";
import {
  appendCustomContentBlock,
  isSafeCustomContentUrl,
  patchSectionCustomConfig,
  sanitizeMarqueeAnnouncement,
  moveCustomContentBlock,
  publishedCustomContentBlocks,
  removeCustomContentBlock,
  replaceCustomContentBlock,
  shouldSaveSectionChangesToLocalDraft,
} from "../src/lib/custom-content";
import type { CustomContentBlock } from "../src/types/catalove";
import { DEFAULT_THEME_CONFIG } from "../src/lib/data/universal-presets";

const text: CustomContentBlock = { id: "text-1", type: "text", title: "Judul", text: "Isi" };
const button: CustomContentBlock = { id: "button-1", type: "button", label: "Lihat", url: "/catalog" };
const image: CustomContentBlock = { id: "image-1", type: "image", image_url: "https://images.example.com/item.jpg", alt: "Produk" };
const divider: CustomContentBlock = { id: "divider-1", type: "divider" };

assert.deepEqual(appendCustomContentBlock([text], button), [text, button]);
assert.deepEqual(appendCustomContentBlock([text], divider), [text, divider]);
assert.deepEqual(replaceCustomContentBlock([text, button], { ...text, text: "Baru" })[0], { ...text, text: "Baru" });
assert.deepEqual(moveCustomContentBlock([text, button, image, divider], "divider-1", -1).map((item) => item.id), ["text-1", "button-1", "divider-1", "image-1"]);
assert.deepEqual(removeCustomContentBlock([text, button], "text-1"), [button]);
assert.equal(isSafeCustomContentUrl("https://catalove.example/"), true);
assert.equal(isSafeCustomContentUrl("/catalog"), true);
assert.equal(isSafeCustomContentUrl("javascript:alert(1)"), false);
assert.equal(isSafeCustomContentUrl("//evil.example"), false);
assert.deepEqual(
  sanitizeMarqueeAnnouncement({ enabled: true, text: "Promo", badge: "BARU", link: "javascript:alert(1)" }),
  { enabled: true, text: "Promo", badge: "BARU", link: "" }
);
assert.deepEqual(
  sanitizeMarqueeAnnouncement({ enabled: true, text: "Promo", link: "/catalog" }),
  { enabled: true, text: "Promo", badge: "", link: "/catalog" }
);
assert.deepEqual(publishedCustomContentBlocks([text, { ...image, image_url: "javascript:alert(1)" }, { ...button, label: "", url: "/catalog" }]), [text]);
assert.deepEqual(publishedCustomContentBlocks([divider]), [divider], "dividers remain part of published custom content");
const configuredTheme = patchSectionCustomConfig(
  {
    ...DEFAULT_THEME_CONFIG,
    color_theme: "matcha_sage",
    section_configs: { custom_content: { title: "Sebelum" }, faq_minimal: { title: "Tanya" } },
  },
  "custom_content",
  { title: "Sesudah", content_blocks: [text] }
);
assert.deepEqual(configuredTheme.section_configs?.custom_content, { title: "Sesudah", content_blocks: [text] });
assert.deepEqual(configuredTheme.section_configs?.faq_minimal, { title: "Tanya" });
assert.equal(configuredTheme.color_theme, "matcha_sage");
assert.equal(shouldSaveSectionChangesToLocalDraft("/s/toko-a", true), true);
assert.equal(shouldSaveSectionChangesToLocalDraft("/s/toko-a", false), false);
assert.equal(shouldSaveSectionChangesToLocalDraft("/canvas", true), false);

console.log("✅ All custom content tests passed!");
