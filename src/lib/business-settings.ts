import { INITIAL_SETTINGS } from "@/lib/data/seed-catalog";
import type { BusinessSettings } from "@/types/bakery";
import { createDebouncedWriter } from "@/lib/debounced-writer";
import {
  CANVAS_SANDBOX_SLUG,
  DEFAULT_STORE_SLUG,
  getCurrentStoreSlug,
  getStoreScopedStorageKey,
  withStoreSlug,
} from "@/lib/store-routing";
import { DEFAULT_TENANT_SECTION_ORDER } from "@/lib/storefront-sections";
import { DEFAULT_CANVAS_DRAFT_ORDER } from "@/lib/canvas-sections";
import {
  hydrateThemeFromCatalogDocument,
  inspectCatalogDocument,
  themeWithCatalogDocumentFromLegacy,
} from "@/lib/catalog-document";
import type { CanvasSectionId } from "@/types/catalove";

function sectionFallback(storeSlug: string, settings: BusinessSettings): CanvasSectionId[] {
  if (storeSlug === CANVAS_SANDBOX_SLUG) return [...DEFAULT_CANVAS_DRAFT_ORDER];
  if (storeSlug !== DEFAULT_STORE_SLUG) return [...DEFAULT_TENANT_SECTION_ORDER];
  return settings.theme_config.canvas_draft_order?.length
    ? settings.theme_config.canvas_draft_order
    : settings.theme_config.section_order?.length
      ? settings.theme_config.section_order
      : ["hero"];
}

function hydrateSettings(settings: BusinessSettings, storeSlug: string): BusinessSettings {
  const recovery = inspectCatalogDocument(settings.theme_config.catalog_document);
  return {
    ...settings,
    catalog_document_recovery_issues: recovery.issues.map((issue) => issue.message),
    theme_config: hydrateThemeFromCatalogDocument(
      settings.theme_config,
      sectionFallback(storeSlug, settings),
    ),
  };
}

function prepareSettingsForSave(settings: BusinessSettings, storeSlug: string): BusinessSettings {
  return {
    ...settings,
    catalog_document_recovery_issues: undefined,
    theme_config: themeWithCatalogDocumentFromLegacy(
      settings.theme_config,
      sectionFallback(storeSlug, settings),
    ),
  };
}

function getDefaultSettings(storeSlug: string): BusinessSettings {
  if (storeSlug === DEFAULT_STORE_SLUG) return INITIAL_SETTINGS;
  if (storeSlug === CANVAS_SANDBOX_SLUG) {
    return {
      ...INITIAL_SETTINGS,
      store_name: "Brand Kamu",
      store_tagline: "Katalog produk brandmu.",
      hero_eyebrow: "Katalog Brand",
      hero_title: "Satu link katalog. Semua produk rapi.",
      hero_subtitle: "Ubah warna, font, tata letak, dan tambah section di Canvas Mode.",
      hero_primary_cta: "Pesan Sekarang",
      hero_secondary_cta: "Lihat contoh",
      theme_config: {
        ...INITIAL_SETTINGS.theme_config,
        hero_style: "split_dynamic",
        section_order: [...DEFAULT_CANVAS_DRAFT_ORDER],
        canvas_draft_order: [...DEFAULT_CANVAS_DRAFT_ORDER],
        hidden_sections: [],
      },
    };
  }
  return {
    ...INITIAL_SETTINGS,
    store_name: "Toko",
    store_tagline: "Katalog resmi Toko.",
    seller_whatsapp: "",
    instagram_handle: "",
    tiktok_handle: "",
    nav_cta_text: "Hubungi Kami",
    hero_eyebrow: "Katalog Resmi",
    hero_title: "Produk Kami",
    hero_subtitle: "Jelajahi produk pilihan dan hubungi toko untuk memesan.",
    hero_primary_cta: "Hubungi via WhatsApp",
    hero_secondary_cta: "Lihat Produk",
    catalog_eyebrow: "Koleksi",
    catalog_title: "Produk Kami",
    footer_tagline: "Katalog resmi Toko.",
    theme_config: {
      ...INITIAL_SETTINGS.theme_config,
      section_order: DEFAULT_TENANT_SECTION_ORDER,
      canvas_draft_order: INITIAL_SETTINGS.theme_config.canvas_draft_order,
      hidden_sections: INITIAL_SETTINGS.theme_config.hidden_sections,
    },
  };
}

export function getDefaultBusinessSettings(storeSlug?: string): BusinessSettings {
  return getDefaultSettings(storeSlug || getCurrentStoreSlug());
}

interface StoreSettingsState {
  inMemorySettings: BusinessSettings | null;
  localEditRevision: number;
  memoryOnlySettings: boolean;
  hasUnsyncedLocalSettings: boolean;
  writer?: ReturnType<typeof createDebouncedWriter<BusinessSettings>>;
}

const settingsByStore = new Map<string, StoreSettingsState>();
const fetchByStore = new Map<string, Promise<BusinessSettings>>();

function getStoreState(storeSlug: string): StoreSettingsState {
  let state = settingsByStore.get(storeSlug);
  if (!state) {
    state = {
      inMemorySettings: null,
      localEditRevision: 0,
      memoryOnlySettings: false,
      hasUnsyncedLocalSettings: false,
    };
    settingsByStore.set(storeSlug, state);
  }
  return state;
}

function getSettingsWriter(storeSlug: string, state: StoreSettingsState) {
  if (state.writer) return state.writer;
  state.writer = createDebouncedWriter<BusinessSettings>(
    async (settings) => {
      const response = await fetch(withStoreSlug("/api/settings", storeSlug), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
        keepalive: true,
      });
      if (!response.ok) throw new Error(`Settings sync failed (${response.status})`);
      const currentState = getStoreState(storeSlug);
      if (JSON.stringify(settings) === JSON.stringify(currentState.inMemorySettings)) {
        currentState.hasUnsyncedLocalSettings = false;
        const result = await response.json?.().catch(() => null);
        if (result?.settings?.catalog_revision && currentState.inMemorySettings &&
            !currentState.hasUnsyncedLocalSettings &&
            JSON.stringify(settings) === JSON.stringify(currentState.inMemorySettings)) {
          const saved = { ...currentState.inMemorySettings, catalog_revision: result.settings.catalog_revision };
          currentState.inMemorySettings = saved;
          try {
            window.localStorage.setItem(getStoreScopedStorageKey("catalove-business-settings-v3", storeSlug), JSON.stringify(saved));
            currentState.memoryOnlySettings = false;
          } catch {
            currentState.memoryOnlySettings = true;
          }
        }
      }
      if (typeof window !== "undefined" && getCurrentStoreSlug() === storeSlug) {
        window.dispatchEvent(new Event("catalove-settings-sync-ok"));
      }
    },
    400,
    () => {
      if (typeof window !== "undefined" && getCurrentStoreSlug() === storeSlug) {
        window.dispatchEvent(new Event("catalove-settings-sync-error"));
      }
    }
  );
  return state.writer;
}

function readStoredSettings(storeSlug: string): { available: boolean; value: string | null } {
  try {
    return {
      available: true,
      value: window.localStorage.getItem(getStoreScopedStorageKey("catalove-business-settings-v3", storeSlug)),
    };
  } catch {
    return { available: false, value: null };
  }
}

function readBusinessSettingsFor(storeSlug: string): BusinessSettings {
  const defaults = getDefaultSettings(storeSlug);
  if (typeof window === "undefined") return hydrateSettings(defaults, storeSlug);
  const state = getStoreState(storeSlug);
  const stored = readStoredSettings(storeSlug);
  if (!stored.available || state.memoryOnlySettings || state.hasUnsyncedLocalSettings) {
    return hydrateSettings(state.inMemorySettings ? { ...defaults, ...state.inMemorySettings } : defaults, storeSlug);
  }
  if (!stored.value) {
    state.inMemorySettings = null;
    return hydrateSettings(defaults, storeSlug);
  }
  try {
    const parsed = hydrateSettings({ ...defaults, ...JSON.parse(stored.value) }, storeSlug);
    state.inMemorySettings = parsed;
    return parsed;
  } catch {
    return INITIAL_SETTINGS;
  }
}

export function readBusinessSettings(storeSlug?: string): BusinessSettings {
  return readBusinessSettingsFor(storeSlug || getCurrentStoreSlug());
}

export function saveBusinessSettings(settings: BusinessSettings) {
  if (typeof window === "undefined") return;
  const storeSlug = getCurrentStoreSlug();
  const normalized = prepareSettingsForSave(settings, storeSlug);
  const state = getStoreState(storeSlug);
  state.inMemorySettings = normalized;
  state.hasUnsyncedLocalSettings = true;
  state.localEditRevision += 1;
  try {
    window.localStorage.setItem(
      getStoreScopedStorageKey("catalove-business-settings-v3", storeSlug),
      JSON.stringify(normalized)
    );
    state.memoryOnlySettings = false;
  } catch {
    state.memoryOnlySettings = true;
  }
  window.dispatchEvent(new Event("catalove-settings-change"));
  if (storeSlug === CANVAS_SANDBOX_SLUG) {
    state.hasUnsyncedLocalSettings = false;
    window.dispatchEvent(new Event("catalove-settings-sync-ok"));
    return;
  }
  window.dispatchEvent(new Event("catalove-settings-sync-saving"));

  // Each tenant gets its own serialized writer and captures its store slug.
  getSettingsWriter(storeSlug, state).schedule(normalized);
}

// Keep tenant canvas edits separate from the settings cache used by buyers.
const canvasDrafts = new Map<string, BusinessSettings>();

function canvasDraftKey(storeSlug: string) {
  return getStoreScopedStorageKey("catalove-tenant-canvas-draft-v1", storeSlug);
}

export function readCanvasDraft(storeSlug = getCurrentStoreSlug()): BusinessSettings | null {
  if (typeof window === "undefined") return null;
  const inMemory = canvasDrafts.get(storeSlug);
  if (inMemory) return inMemory;
  try {
    const stored = window.localStorage.getItem(canvasDraftKey(storeSlug));
    if (!stored) return null;
    const value = JSON.parse(stored);
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

export function saveCanvasDraft(settings: BusinessSettings) {
  const storeSlug = getCurrentStoreSlug();
  const normalized = prepareSettingsForSave(settings, storeSlug);
  canvasDrafts.set(storeSlug, normalized);
  try {
    window.localStorage.setItem(canvasDraftKey(storeSlug), JSON.stringify(normalized));
  } catch {
    // The draft remains editable in memory for this session.
    window.dispatchEvent(new Event("catalove-canvas-storage-error"));
  }
  window.dispatchEvent(new Event("catalove-settings-change"));
}

export function clearPublishedCanvasDraft(draft: BusinessSettings, storeSlug: string) {
  if (JSON.stringify(readCanvasDraft(storeSlug)) !== JSON.stringify(draft)) return;
  canvasDrafts.delete(storeSlug);
  try {
    window.localStorage.removeItem(canvasDraftKey(storeSlug));
  } catch {
    // Browser storage can be unavailable.
  }
  window.dispatchEvent(new Event("catalove-settings-change"));
}

const publishingCanvasStores = new Set<string>();

export async function publishCanvasDraft(
  draft: BusinessSettings,
  publishedTheme: BusinessSettings["theme_config"],
  storeSlug: string
): Promise<boolean> {
  if (publishingCanvasStores.has(storeSlug)) return false;
  publishingCanvasStores.add(storeSlug);
  const state = getStoreState(storeSlug);
  const normalizedDraft = prepareSettingsForSave(draft, storeSlug);
  const normalizedTheme = themeWithCatalogDocumentFromLegacy(
    { ...getDefaultSettings(storeSlug).theme_config, ...publishedTheme },
    sectionFallback(storeSlug, { ...getDefaultSettings(storeSlug), theme_config: publishedTheme }),
  );
  const notify = (status: string) => {
    if (getCurrentStoreSlug() === storeSlug) window.dispatchEvent(new Event(status));
  };
  notify("catalove-settings-sync-saving");
  try {
    await state.writer?.flush();
    if (state.hasUnsyncedLocalSettings) throw new Error("Pending settings sync");
    const revision = state.localEditRevision;
    const response = await fetch(withStoreSlug("/api/settings", storeSlug), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...normalizedDraft, theme_config: normalizedTheme, expectedCatalogRevision: draft.catalog_revision ?? null }),
    });
    const result = await response.json();
    if (response.status === 409) {
      notify("catalove-canvas-publish-conflict");
      return false;
    }
    if (!response.ok || !result?.success || !result.settings) throw new Error("Publish failed");
    if (state.localEditRevision === revision) {
      state.localEditRevision += 1;
      state.inMemorySettings = hydrateSettings({ ...getDefaultSettings(storeSlug), ...result.settings }, storeSlug);
      try {
        window.localStorage.setItem(
          getStoreScopedStorageKey("catalove-business-settings-v3", storeSlug),
          JSON.stringify(state.inMemorySettings)
        );
        state.memoryOnlySettings = false;
      } catch {
        state.memoryOnlySettings = true;
      }
    }
    clearPublishedCanvasDraft(normalizedDraft, storeSlug);
    notify("catalove-settings-sync-ok");
    return true;
  } catch {
    notify("catalove-settings-sync-error");
    return false;
  } finally {
    publishingCanvasStores.delete(storeSlug);
  }
}

export async function importSandboxDesignForCurrentStore(): Promise<boolean> {
  const storeSlug = getCurrentStoreSlug();
  if (storeSlug === DEFAULT_STORE_SLUG || storeSlug === CANVAS_SANDBOX_SLUG || !hasSavedCanvasSandbox()) return false;
  const existing = readCanvasDraft(storeSlug);
  const source = readBusinessSettings(CANVAS_SANDBOX_SLUG).theme_config;
  const latest = await fetchBusinessSettings({ requireFresh: true });
  if (!source || !latest.catalog_revision || getCurrentStoreSlug() !== storeSlug ||
      JSON.stringify(readCanvasDraft(storeSlug)) !== JSON.stringify(existing)) return false;
  const preview = existing ?? latest;
  saveCanvasDraft({
    ...preview,
    theme_config: {
      ...preview.theme_config,
      ...source,
      section_order: latest.theme_config.section_order,
    },
  });
  return true;
}

export function hasSavedCanvasSandbox(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return (
      window.localStorage.getItem(
        getStoreScopedStorageKey("catalove-business-settings-v3", CANVAS_SANDBOX_SLUG)
      ) !== null
    );
  } catch {
    return false;
  }
}

export async function flushBusinessSettings(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const state = getStoreState(getCurrentStoreSlug());
  await state.writer?.flush();
  return !state.hasUnsyncedLocalSettings;
}

export async function retryBusinessSettingsSync(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const storeSlug = getCurrentStoreSlug();
  const state = getStoreState(storeSlug);
  const latest = state.inMemorySettings || readBusinessSettingsFor(storeSlug);
  state.inMemorySettings = latest;
  state.hasUnsyncedLocalSettings = true;
  window.dispatchEvent(new Event("catalove-settings-sync-saving"));
  const writer = getSettingsWriter(storeSlug, state);
  writer.schedule(latest);
  await writer.flush();
  return !state.hasUnsyncedLocalSettings;
}

async function fetchBusinessSettingsFor(storeSlug: string, requireFresh = false): Promise<BusinessSettings> {
  if (typeof window === "undefined") return getDefaultSettings(storeSlug);
  if (storeSlug === CANVAS_SANDBOX_SLUG) return readBusinessSettingsFor(storeSlug);
  const state = getStoreState(storeSlug);
  const startRevision = state.localEditRevision;
  const localSnapshot = readStoredSettings(storeSlug);
  try {
    const res = await fetch(withStoreSlug("/api/settings", storeSlug), { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      if (data?.settings) {
        if (data.persisted === false) {
          if (requireFresh) throw new Error("Settings were not loaded from the server");
          return readBusinessSettingsFor(storeSlug);
        }

        const latestSnapshot = readStoredSettings(storeSlug);
        if (
          state.localEditRevision !== startRevision ||
          state.hasUnsyncedLocalSettings ||
          latestSnapshot.available !== localSnapshot.available ||
          latestSnapshot.value !== localSnapshot.value
        ) {
          if (requireFresh) throw new Error("Settings changed while loading");
          return readBusinessSettingsFor(storeSlug);
        }
        const settings = hydrateSettings({ ...getDefaultSettings(storeSlug), ...data.settings }, storeSlug);
        state.inMemorySettings = settings;
        try {
          window.localStorage.setItem(
            getStoreScopedStorageKey("catalove-business-settings-v3", storeSlug),
            JSON.stringify(settings)
          );
          state.memoryOnlySettings = false;
        } catch {
          state.memoryOnlySettings = true;
        }
        if (getCurrentStoreSlug() === storeSlug) {
          window.dispatchEvent(new Event("catalove-settings-change"));
        }
        return settings;
      }
    }
  } catch (error) {
    if (requireFresh) throw error;
  }
  if (requireFresh) throw new Error("Settings are unavailable");
  return readBusinessSettingsFor(storeSlug);
}

export async function fetchBusinessSettings(options?: { requireFresh?: boolean }): Promise<BusinessSettings> {
  if (typeof window === "undefined") return INITIAL_SETTINGS;
  const storeSlug = getCurrentStoreSlug();
  if (options?.requireFresh) return fetchBusinessSettingsFor(storeSlug, true);
  const existing = fetchByStore.get(storeSlug);
  if (existing) return existing;

  const pending = fetchBusinessSettingsFor(storeSlug);
  fetchByStore.set(storeSlug, pending);
  try {
    return await pending;
  } finally {
    if (fetchByStore.get(storeSlug) === pending) fetchByStore.delete(storeSlug);
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {
    for (const state of settingsByStore.values()) void state.writer?.flush();
  });
}
