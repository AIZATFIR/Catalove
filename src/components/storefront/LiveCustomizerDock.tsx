"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CanvasConflictNotice } from "@/components/storefront/CanvasConflictNotice";
import { usePathname, useRouter } from "next/navigation";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  GripVertical,
  LayoutGrid,
  Loader2,
  Palette,
  Plus,
  QrCode,
  Redo2,
  RefreshCw,
  RotateCcw,
  Sliders,
  Trash2,
  Type,
  Undo2,
  X,
} from "lucide-react";
import { useBusinessSettings } from "@/hooks/useBusinessSettings";
import { useStorefrontEditorAccess } from "@/hooks/useStorefrontEditorAccess";
import {
  publishCanvasDraft,
  readCanvasDraft,
  saveCanvasDraft,
  readBusinessSettings,
  hasSavedCanvasSandbox,
  saveBusinessSettings,
} from "@/lib/business-settings";
import {
  type CanvasHistoryState,
  createCanvasHistory,
  getAvailableCanvasSections,
  getHiddenCanvasSections,
  hasUnpublishedCanvasOrder,
  normalizeCanvasSections,
  publishCanvasSectionOrder,
  pushCanvasHistory,
  recoverCanvasSectionOrder,
  reorderCanvasSection,
  redoCanvasHistory,
  undoCanvasHistory,
  updateCanvasSectionOrder,
  setCanvasSectionVisibility,
} from "@/lib/canvas-sections";
import {
  DEFAULT_THEME_CONFIG,
  INDUSTRY_PRESETS,
} from "@/lib/data/universal-presets";
import { cakeService } from "@/lib/services/cake-service";
import { normalizeHexColor } from "@/lib/theme-colors";
import { THEME_COLOR_MAP } from "@/components/theme/ThemeProvider";
import {
  DEFAULT_CANVAS_ORDER,
  DEFAULT_SHOWCASE_ORDER,
  openCataloveWhatsApp,
} from "@/components/storefront/PricingSection";
import { ALL_CANVAS_SECTIONS } from "@/lib/canvas-section-registry";
import { getAllowedStorefrontSections } from "@/lib/storefront-sections";
import { restoreCatalogSectionSnapshot, snapshotCatalogSections } from "@/lib/catalog-document";
import { getStoreSlugFromPath, isCanvasSandboxPath, isTenantStorefrontPath } from "@/lib/store-routing";
import type {
  BodyScaleOption,
  BusinessSettings,
  CanvasSectionId,
  CatalogDocumentSection,
  CardStyleOption,
  CatalogLayoutOption,
  ColorThemeOption,
  CustomColorPalette,
  FontBodyOption,
  FontHeadingOption,
  HeadingScaleOption,
  HeroStyleOption,
  IndustryPreset,
  ThemeConfig,
} from "@/types/catalove";

type DockTab = "posisi" | "warna" | "model" | "brand";

type SectionDraftSnapshot = { sections: CatalogDocumentSection[] };

function snapshotFromTheme(theme: ThemeConfig): SectionDraftSnapshot {
  return { sections: snapshotCatalogSections(theme, DEFAULT_CANVAS_ORDER) };
}

const SECTION_LABELS: Record<CanvasSectionId, string> =
  ALL_CANVAS_SECTIONS.reduce((acc, item) => {
    acc[item.id] = item.title;
    return acc;
  }, {} as Record<CanvasSectionId, string>);

function SortableSectionRow({
  id,
  index,
  total,
  onMoveUp,
  onMoveDown,
  onHide,
  onRemove,
}: {
  id: CanvasSectionId;
  index: number;
  total: number;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onHide: () => void;
  onRemove: () => void;
}) {
  const label = SECTION_LABELS[id] || id;
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 10 : undefined,
        opacity: isDragging ? 0.72 : 1,
      }}
      className="flex flex-col gap-1 rounded-2xl bg-[var(--storefront-surface)] px-2 py-1.5 text-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex min-w-0 items-center gap-1.5">
        <button
          ref={setActivatorNodeRef}
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Tahan untuk geser ${label}`}
          title="Tahan untuk mengubah urutan"
          className="touch-target flex h-10 w-10 shrink-0 cursor-grab items-center justify-center rounded-xl text-[var(--storefront-muted)] hover:bg-black/[0.05] active:cursor-grabbing dark:hover:bg-white/[0.08]"
          style={{ touchAction: "none" }}
        >
          <GripVertical className="h-4 w-4" aria-hidden="true" />
        </button>
        <span className="min-w-0 truncate font-medium">
          {index + 1}. {label}
        </span>
      </div>
      <div className="flex w-full shrink-0 items-center justify-end gap-1 sm:w-auto">
        <button
          type="button"
          disabled={index === 0}
          onClick={onMoveUp}
          aria-label={`Geser atas ${label}`}
          className="touch-target rounded-lg p-2 hover:bg-black/[0.05] disabled:opacity-30 dark:hover:bg-white/[0.08]"
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={index === total - 1}
          onClick={onMoveDown}
          aria-label={`Geser bawah ${label}`}
          className="touch-target rounded-lg p-2 hover:bg-black/[0.05] disabled:opacity-30 dark:hover:bg-white/[0.08]"
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={total <= 1}
          onClick={onHide}
          aria-label={`Sembunyikan ${label}`}
          title={`Sembunyikan ${label}`}
          className="touch-target rounded-lg p-2 text-[var(--storefront-muted)] hover:bg-black/[0.05] disabled:opacity-30 dark:hover:bg-white/[0.08]"
        >
          <EyeOff className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={total <= 1}
          onClick={onRemove}
          aria-label={`Hapus ${label}`}
          className="touch-target rounded-lg p-2 text-rose-500 hover:bg-rose-500/10 disabled:opacity-30"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

const HERO_STYLES: { id: HeroStyleOption; label: string }[] = [
  { id: "split_dynamic", label: "Split Kanan" },
  { id: "split_reverse", label: "Split Kiri" },
  { id: "minimal_center", label: "Center" },
  { id: "bento_grid", label: "Bento" },
  { id: "rotating_showcase", label: "Showcase" },
];

const SCROLL_MODES: {
  id: CatalogLayoutOption;
  label: string;
  cols?: 2 | 3 | 4;
}[] = [
  { id: "pinterest_masonry", label: "Waterfall" },
  { id: "tiktok_feed", label: "Snap" },
  { id: "grid_2", label: "Grid 2", cols: 2 },
  { id: "grid_3", label: "Grid 3", cols: 3 },
  { id: "grid_4", label: "Grid 4", cols: 4 },
];

const CARD_STYLES: { id: CardStyleOption; label: string }[] = [
  { id: "clean_flat", label: "Flat" },
  { id: "minimal_mono", label: "Mono" },
  { id: "modern_glass", label: "Surface" },
  { id: "bordered_clay", label: "Border" },
];

const BODY_FONTS: { id: FontBodyOption; label: string }[] = [
  { id: "jakarta", label: "Jakarta" },
  { id: "inter", label: "Inter" },
  { id: "outfit", label: "Outfit" },
];

const HEADING_SCALES: { id: HeadingScaleOption; label: string }[] = [
  { id: "sm", label: "S" },
  { id: "md", label: "M" },
  { id: "lg", label: "L" },
  { id: "xl", label: "XL" },
];

const BODY_SCALES: { id: BodyScaleOption; label: string }[] = [
  { id: "sm", label: "S" },
  { id: "md", label: "M" },
  { id: "lg", label: "L" },
];

const PRESET_OPTIONS: { id: IndustryPreset; label: string }[] = [
  { id: "general", label: "Template" },
  { id: "fashion", label: "Fashion" },
  { id: "bakery", label: "Bakery" },
  { id: "florist", label: "Florist" },
  { id: "crafts", label: "Craft" },
  { id: "gadgets", label: "Gadget" },
  { id: "services", label: "Jasa" },
];

const COLOR_SWATCHES: {
  id: ColorThemeOption;
  label: string;
  hex: string;
}[] = [
  { id: "warm_oat", label: "Oat", hex: "#C27838" },
  { id: "noir_gold", label: "Noir", hex: "#D97706" },
  { id: "matcha_sage", label: "Matcha", hex: "#15803D" },
  { id: "rose_velvet", label: "Rose", hex: "#BE185D" },
  { id: "minimal_slate", label: "Ceramic Jade", hex: "#71877A" },
  { id: "sunset_terracotta", label: "Terra", hex: "#EA580C" },
  { id: "cyber_neo", label: "Neo", hex: "#0284C7" },
];

const HEADING_FONTS: { id: FontHeadingOption; label: string }[] = [
  { id: "playfair", label: "Playfair" },
  { id: "cormorant", label: "Cormorant" },
  { id: "syne", label: "Syne" },
  { id: "space_grotesk", label: "Space" },
  { id: "outfit", label: "Outfit" },
  { id: "jakarta", label: "Jakarta" },
  { id: "inter", label: "Inter" },
];

export function LiveCustomizerDock() {
  const pathname = usePathname() || "/";
  const canEditStorefront = useStorefrontEditorAccess();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [publishingCanvas, setPublishingCanvas] = useState(false);
  const [activeTab, setActiveTab] = useState<DockTab>("posisi");
  const [isCanvasMode, setIsCanvasMode] = useState(false);
  const settings = useBusinessSettings(isCanvasMode);
  const sectionSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 160, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const readEditorSettings = () => (isTenantStorefrontPath(pathname) ? readCanvasDraft() : null) ?? readBusinessSettings();
  const saveEditorSettings = isTenantStorefrontPath(pathname) ? saveCanvasDraft : saveBusinessSettings;

  const [hasSavedCanvas, setHasSavedCanvas] = useState(false);
  const [applyingPreset, setApplyingPreset] = useState<IndustryPreset | null>(
    null
  );
  const [colorDrafts, setColorDrafts] = useState<Record<string, string>>({});
  const [canvasConflict, setCanvasConflict] = useState(false);
  useEffect(() => {
    const showConflict = () => setCanvasConflict(true);
    window.addEventListener("catalove-canvas-publish-conflict", showConflict);
    return () => window.removeEventListener("catalove-canvas-publish-conflict", showConflict);
  }, []);
  const [syncStatus, setSyncStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [retryingSync, setRetryingSync] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const [sectionHistory, setSectionHistory] = useState<
    CanvasHistoryState<SectionDraftSnapshot>
  >(() =>
    createCanvasHistory(
      snapshotFromTheme({
        ...DEFAULT_THEME_CONFIG,
        ...(settings.theme_config || {}),
      })
    )
  );

  useEffect(() => {
    const handleCanvasState = (e: Event) => {
      const detail = (e as CustomEvent<{ active?: boolean }>).detail;
      if (typeof detail?.active === "boolean") {
        setIsCanvasMode(detail.active);
      }
    };
    window.addEventListener("catalove-canvas-state", handleCanvasState);
    const params = new URLSearchParams(window.location.search);
    setIsCanvasMode(
      window.location.hash === "#canvas" || params.get("canvas") === "1"
    );
    return () => {
      window.removeEventListener("catalove-canvas-state", handleCanvasState);
    };
  }, []);

  useEffect(() => {
    const openCustomizer = () => setIsOpen(true);
    window.addEventListener("catalove-open-customizer", openCustomizer);
    return () => window.removeEventListener("catalove-open-customizer", openCustomizer);
  }, []);

  useEffect(() => {
    const handleSaving = () => setSyncStatus("saving");
    const handleSyncError = () => setSyncStatus("error");
    const handleSyncSuccess = () => setSyncStatus("saved");
    window.addEventListener("catalove-settings-sync-saving", handleSaving);
    window.addEventListener("catalove-settings-sync-error", handleSyncError);
    window.addEventListener("catalove-settings-sync-ok", handleSyncSuccess);
    return () => {
      window.removeEventListener("catalove-settings-sync-saving", handleSaving);
      window.removeEventListener("catalove-settings-sync-error", handleSyncError);
      window.removeEventListener("catalove-settings-sync-ok", handleSyncSuccess);
    };
  }, []);

  useEffect(() => {
    setHasSavedCanvas(hasSavedCanvasSandbox());
    const onSettingsChange = () => setHasSavedCanvas(hasSavedCanvasSandbox());
    window.addEventListener("catalove-settings-change", onSettingsChange);
    return () => {
      window.removeEventListener("catalove-settings-change", onSettingsChange);
    };
  }, [pathname]);

  const isTenantStorefront = isTenantStorefrontPath(pathname);
  const isCanvasSandbox = isCanvasSandboxPath(pathname);

  useEffect(() => {
    if (!isTenantStorefront || (syncStatus !== "saving" && syncStatus !== "error")) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [isTenantStorefront, syncStatus]);

  const activeTheme = useMemo(
    () => ({
      ...DEFAULT_THEME_CONFIG,
      ...(settings.theme_config || {}),
    }),
    [settings.theme_config]
  );

  const orderField = "canvas_draft_order" as const;
  const allowedSections = useMemo(
    () => getAllowedStorefrontSections(pathname || "/", ALL_CANVAS_SECTIONS),
    [pathname]
  );
  const allowedSectionIds = useMemo(
    () => new Set(allowedSections.map((section) => section.id)),
    [allowedSections]
  );

  const sectionRecovery = useMemo(() => {
    const saved = activeTheme.canvas_draft_order;
    const fallback = DEFAULT_CANVAS_ORDER;
    return recoverCanvasSectionOrder(
      saved,
      allowedSectionIds,
      fallback,
      activeTheme.hidden_sections
    );
  }, [activeTheme.canvas_draft_order, activeTheme.hidden_sections, allowedSectionIds]);

  const sectionOrder: CanvasSectionId[] = sectionRecovery.sections;
  const hiddenSectionOrder = getHiddenCanvasSections(
    activeTheme,
    allowedSectionIds,
    DEFAULT_CANVAS_ORDER
  );

  const hasUnpublishedSections = useMemo(
    () =>
      hasUnpublishedCanvasOrder(
        activeTheme,
        allowedSectionIds,
        DEFAULT_CANVAS_ORDER
      ),
    [activeTheme, allowedSectionIds]
  );

  const availableToAdd = useMemo(
    () => getAvailableCanvasSections([...sectionOrder, ...hiddenSectionOrder], allowedSections),
    [allowedSections, hiddenSectionOrder, sectionOrder]
  );

  const presetBasePalette =
    (THEME_COLOR_MAP[activeTheme.color_theme] || THEME_COLOR_MAP.warm_oat).light;

  const currentCustomColors: CustomColorPalette = {
    enabled: Boolean(activeTheme.custom_colors?.enabled),
    accent: activeTheme.custom_colors?.accent || presetBasePalette.accent,
    bg: activeTheme.custom_colors?.bg || presetBasePalette.bg,
    surface: activeTheme.custom_colors?.surface || presetBasePalette.surface,
    ink: activeTheme.custom_colors?.ink || presetBasePalette.ink,
  };

  if (pathname !== "/" && !isCanvasSandbox && !isTenantStorefront) return null;
  if (!canEditStorefront) return null;

  const handleToggleCanvas = () => {
    if (!isCanvasSandbox && !isTenantStorefront) {
      router.push("/canvas");
      return;
    }
    window.dispatchEvent(new CustomEvent("catalove-toggle-canvas"));
  };

  const commitThemePatch = (
    patch: Partial<typeof activeTheme>,
    announcement?: string,
    recordHistory = false
  ) => {
    const latest = readEditorSettings();
    const latestTheme = { ...DEFAULT_THEME_CONFIG, ...(latest.theme_config || {}) };
    if (recordHistory) {
      const nextTheme = { ...latestTheme, ...patch };
      setSectionHistory((prev) => pushCanvasHistory(prev, snapshotFromTheme(nextTheme)));
    }
    saveEditorSettings({
      ...latest,
      theme_config: {
        ...latestTheme,
        ...patch,
      },
    });
    if (announcement) setLiveAnnouncement(announcement);
  };

  const commitSectionSnapshot = (snapshot: SectionDraftSnapshot, announcement: string) => {
    const latest = readEditorSettings();
    const restoredTheme = restoreCatalogSectionSnapshot(
      { ...DEFAULT_THEME_CONFIG, ...(latest.theme_config || {}) },
      snapshot.sections,
      DEFAULT_CANVAS_ORDER
    );
    saveEditorSettings({ ...latest, theme_config: restoredTheme });
    setLiveAnnouncement(announcement);
  };

  const updateTheme = (patch: Partial<typeof activeTheme>) => {
    commitThemePatch(patch);
  };

  const handleSectionOrderChange = (
    action: "add" | "remove" | "move-up" | "move-down",
    id: CanvasSectionId
  ) => {
    // Read the latest saved state on every click. React can batch rapid clicks,
    // so deriving edits from the last rendered order could discard a previous edit.
    const latest = readEditorSettings();
    const theme = { ...DEFAULT_THEME_CONFIG, ...(latest.theme_config || {}) };
    const updatedTheme = updateCanvasSectionOrder(
      theme,
      action,
      id,
      allowedSectionIds,
      DEFAULT_CANVAS_ORDER
    );
    const nextOrder = recoverCanvasSectionOrder(
      updatedTheme.canvas_draft_order,
      allowedSectionIds,
      DEFAULT_CANVAS_ORDER,
      updatedTheme.hidden_sections
    ).sections;
    setSectionHistory((prev) => {
      const seeded =
        prev.past.length === 0 &&
        prev.future.length === 0 &&
        JSON.stringify(prev.present) !== JSON.stringify(snapshotFromTheme(theme))
          ? createCanvasHistory(snapshotFromTheme(theme))
          : prev;
      return pushCanvasHistory(seeded, snapshotFromTheme(updatedTheme));
    });
    saveEditorSettings({
      ...latest,
      theme_config: {
        ...updatedTheme,
      },
    });
    const label = SECTION_LABELS[id] || id;
    if (action === "add") {
      setLiveAnnouncement(`${label} ditambahkan. Total ${nextOrder.length} section.`);
    } else if (action === "remove") {
      setLiveAnnouncement(`${label} dihapus dari draft. Bisa ditambahkan lagi kapan saja.`);
    } else {
      const newPos = nextOrder.indexOf(id) + 1;
      setLiveAnnouncement(`${label} dipindahkan ke posisi ${newPos} dari ${nextOrder.length}.`);
    }
  };

  const handleSectionDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const fromId = String(active.id) as CanvasSectionId;
    const toId = String(over.id) as CanvasSectionId;
    if (!allowedSectionIds.has(fromId) || !allowedSectionIds.has(toId)) return;

    const latest = readEditorSettings();
    const theme = { ...DEFAULT_THEME_CONFIG, ...(latest.theme_config || {}) };
    const currentOrder = normalizeCanvasSections(
      theme.canvas_draft_order,
      allowedSectionIds,
      DEFAULT_CANVAS_ORDER,
      []
    );
    const visibleOrder = currentOrder.filter((id) => !theme.hidden_sections?.includes(id));
    const nextVisibleOrder = reorderCanvasSection(visibleOrder, fromId, toId);
    if (nextVisibleOrder.every((id, index) => id === visibleOrder[index])) return;
    const hidden = new Set(theme.hidden_sections || []);
    let visibleIndex = 0;
    const nextOrder = currentOrder.map((id) => hidden.has(id) ? id : nextVisibleOrder[visibleIndex++]);

    commitThemePatch(
      { [orderField]: nextOrder },
      `${SECTION_LABELS[fromId]} dipindahkan ke posisi ${nextVisibleOrder.indexOf(fromId) + 1}.`,
      true
    );
  };

  const handleToggleSectionVisibility = (id: CanvasSectionId, visible: boolean) => {
    const latest = readEditorSettings();
    const theme = { ...DEFAULT_THEME_CONFIG, ...(latest.theme_config || {}) };
    const updatedTheme = setCanvasSectionVisibility(
      theme,
      id,
      visible,
      allowedSectionIds,
      DEFAULT_CANVAS_ORDER
    );
    commitThemePatch(
      { canvas_draft_order: updatedTheme.canvas_draft_order, hidden_sections: updatedTheme.hidden_sections },
      `${SECTION_LABELS[id]} ${visible ? "ditampilkan" : "disembunyikan"}.`,
      true
    );
  };

  const handleAddSection = (id: CanvasSectionId) => {
    handleSectionOrderChange("add", id);
    // The storefront owns Canvas mode state. Notify it so the new draft is
    // rendered immediately, including when the dock was opened while OFF.
    window.dispatchEvent(
      new CustomEvent("catalove-toggle-canvas", { detail: { open: true } })
    );
  };

  const handleRemoveSection = (id: CanvasSectionId) => {
    if (sectionOrder.length <= 1) return;
    handleSectionOrderChange("remove", id);
  };

  const handleLoadShowcaseSections = () => {
    commitThemePatch(
      {
        [orderField]: normalizeCanvasSections(
          DEFAULT_SHOWCASE_ORDER,
          allowedSectionIds,
          DEFAULT_CANVAS_ORDER
        ),
        hidden_sections: [],
      },
      "Preset section lengkap dimuat ke draft.",
      true
    );
  };

  const handleResetHeroOnly = () => {
    commitThemePatch(
      {
        [orderField]: ["hero"],
        hidden_sections: [],
      },
      "Draft dikembalikan ke Hero saja.",
      true
    );
  };

  const handleUndoSection = () => {
    if (sectionHistory.past.length === 0) return;
    const prevState = undoCanvasHistory(sectionHistory);
    setSectionHistory(prevState);
    commitSectionSnapshot(prevState.present, "Perubahan section sebelumnya dipulihkan.");
  };

  const handleRedoSection = () => {
    if (sectionHistory.future.length === 0) return;
    const nextState = redoCanvasHistory(sectionHistory);
    setSectionHistory(nextState);
    commitSectionSnapshot(nextState.present, "Perubahan section diterapkan ulang.");
  };


  const handlePublishDraft = async () => {
    if (publishingCanvas) return;
    setPublishingCanvas(true);
    setCanvasConflict(false);
    try {
      const storeSlug = getStoreSlugFromPath(pathname);
      const latest = readEditorSettings();
      const latestTheme = { ...DEFAULT_THEME_CONFIG, ...(latest.theme_config || {}) };
      const saved = await publishCanvasDraft(
        latest,
        publishCanvasSectionOrder(latestTheme, allowedSectionIds, DEFAULT_CANVAS_ORDER),
        storeSlug
      );
      setLiveAnnouncement(saved ? "Susunan section tersimpan." : "Gagal menerapkan susunan. Draft tetap tersedia.");
    } finally {
      setPublishingCanvas(false);
    }
  };

  const handleRetrySync = async () => {
    if (retryingSync) return;
    setRetryingSync(true);
    setSyncStatus("saving");
    try {
      await handlePublishDraft();
    } finally {
      setRetryingSync(false);
    }
  };

  const handleApplyPreset = async (presetKey: IndustryPreset) => {
    setApplyingPreset(presetKey);
    try {
      const bundle = INDUSTRY_PRESETS[presetKey] || INDUSTRY_PRESETS.general;
      const merged: BusinessSettings = {
        ...settings,
        ...bundle.settings,
        seller_whatsapp: settings.seller_whatsapp,
        industry_preset: presetKey,
        theme_config: {
          ...DEFAULT_THEME_CONFIG,
          ...(bundle.settings.theme_config || {}),
          section_order: activeTheme.section_order,
            canvas_draft_order: activeTheme.canvas_draft_order,
          hidden_sections: activeTheme.hidden_sections,
        },
      };
      saveEditorSettings(merged);
      if (!isTenantStorefront) await cakeService.applyIndustryPresetCatalog(presetKey);
    } finally {
      setApplyingPreset(null);
    }
  };

  const handleUpdateScrollMode = (
    layout: CatalogLayoutOption,
    cols?: 2 | 3 | 4
  ) => {
    saveEditorSettings({
      ...settings,
      catalog_layout: layout,
      theme_config: {
        ...activeTheme,
        catalog_layout: layout,
        ...(cols ? { catalog_columns_desktop: cols } : {}),
      },
    });
  };

  const handleUpdateColorSwatch = (color: ColorThemeOption) => {
    setColorDrafts({});
    updateTheme({
      color_theme: color,
      custom_colors: undefined,
    });
  };

  const handleUpdateCustomColor = (
    field: "accent" | "bg" | "surface" | "ink",
    hex: string
  ) => {
    const normalized = normalizeHexColor(hex);
    if (!normalized) return;
    updateTheme({
      custom_colors: {
        ...currentCustomColors,
        enabled: true,
        [field]: normalized,
      },
    });
    setColorDrafts((current) => ({ ...current, [field]: normalized }));
  };

  const handleColorDraftChange = (
    field: "accent" | "bg" | "surface" | "ink",
    value: string
  ) => {
    setColorDrafts((current) => ({ ...current, [field]: value }));
    const normalized = normalizeHexColor(value);
    if (normalized) handleUpdateCustomColor(field, normalized);
  };

  if (pathname === "/") {
    return (
      <div className="fixed bottom-4 left-4 z-40">
        <button
          type="button"
          onClick={() => router.push("/canvas")}
          className="touch-target group inline-flex items-center gap-2.5 rounded-full bg-[var(--storefront-surface)]/95 px-4 py-2.5 text-sm font-semibold text-[var(--storefront-ink)] shadow-lg shadow-black/[0.08] backdrop-blur-md hover:brightness-95 active:scale-95 transition-all"
          aria-label="Canvas Mode"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--storefront-accent)] text-white">
            <Sliders className="h-3.5 w-3.5" />
          </span>
          <span>Canvas Mode</span>
          {hasSavedCanvas && (
            <span className="h-2 w-2 rounded-full bg-[var(--storefront-accent)]" title="Perubahan Canvas tersimpan" />
          )}
        </button>
      </div>
    );
  }

  if (isCanvasSandbox && pathname.startsWith("/canvas/products/")) return null;

  return (
    <div className="fixed bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-auto z-40 pointer-events-none">
      {!isOpen && !isCanvasMode ? (
        <div className="pointer-events-auto inline-flex">
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className={`touch-target group inline-flex items-center gap-2.5 rounded-full px-4 py-2.5 text-sm font-semibold shadow-lg shadow-black/[0.1] backdrop-blur-md hover:brightness-95 active:scale-95 transition-all ${
              isCanvasMode
                ? "bg-[var(--storefront-accent)] text-white"
                : "bg-[var(--storefront-surface)]/95 text-[var(--storefront-ink)]"
            }`}
            aria-label="Canvas Mode"
          >
            <Sliders className="h-4 w-4" />
            <span>Canvas Mode</span>
            {isCanvasMode && (
              <span className="h-2 w-2 rounded-full bg-white/90" />
            )}
          </button>
        </div>
      ) : isOpen ? (
        <aside
          aria-label="Canvas Mode"
          className="pointer-events-auto w-full sm:w-[23rem] max-w-[calc(100vw-1.5rem)] rounded-3xl bg-[var(--storefront-background)]/95 p-4 text-[var(--storefront-ink)] shadow-2xl shadow-black/15 backdrop-blur-2xl space-y-3.5 animate-slide-up max-h-[78dvh] overflow-y-auto overflow-x-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-black/[0.05] dark:border-white/[0.08]">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--storefront-accent)] text-white">
                <Palette className="h-4 w-4" />
              </span>
              <h2 className="font-serif text-base font-bold leading-none truncate">
                Canvas Mode
              </h2>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={handleToggleCanvas}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                  isCanvasMode
                    ? "bg-[var(--storefront-accent)] text-white"
                    : "bg-[var(--storefront-surface)] text-[var(--storefront-ink)]"
                }`}
              >
                {isCanvasMode ? "Edit" : "Preview"}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-full p-2 text-[var(--storefront-muted)] hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span
              role="status"
              className={`font-medium ${
                !isTenantStorefront
                  ? "text-[var(--storefront-muted)]"
                  : syncStatus === "error"
                    ? "text-rose-600 dark:text-rose-400"
                    : syncStatus === "saving"
                      ? "text-amber-700 dark:text-amber-300"
                      : "text-[var(--storefront-muted)]"
              }`}
            >
              {!isTenantStorefront
                ? "Sandbox lokal"
                : syncStatus === "saving"
                  ? "Menyimpan..."
                  : syncStatus === "saved"
                    ? "Tersimpan"
                    : syncStatus === "error"
                      ? "Gagal simpan"
                      : "Draft perangkat"}
            </span>
            {isTenantStorefront && (hasUnpublishedSections || Boolean(readCanvasDraft())) && (
              <button
                type="button"
                onClick={() => void handlePublishDraft()}
                  disabled={publishingCanvas}
                className="rounded-full bg-[var(--storefront-accent)] px-3 py-1 text-xs font-semibold text-white hover:opacity-90"
              >
                {publishingCanvas ? "Menerapkan…" : "Terapkan"}
              </button>
            )}
          </div>

          {canvasConflict && <CanvasConflictNotice onResolved={() => {
              setCanvasConflict(false);
              setSyncStatus("idle");
            }} />}
          {isTenantStorefront && syncStatus === "error" && (
            <div role="alert" className="rounded-2xl bg-amber-500/10 px-3 py-2.5 text-xs leading-relaxed text-amber-800 dark:text-amber-200 space-y-2">
              <p>
                Tersimpan lokal, belum sinkron ke server.
              </p>
              <button
                type="button"
                disabled={retryingSync}
                onClick={() => void handleRetrySync()}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/80 dark:bg-stone-900 px-3 py-1 text-xs font-semibold text-amber-900 dark:text-amber-100 hover:opacity-90 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${retryingSync ? "animate-spin" : ""}`} />
                <span>{retryingSync ? "Mencoba..." : "Coba lagi"}</span>
              </button>
            </div>
          )}

          {sectionRecovery.recovered && (
            <p role="status" className="rounded-2xl bg-[var(--storefront-surface)] px-3 py-2 text-xs text-[var(--storefront-ink)]">
              Susunan section dipulihkan otomatis.
            </p>
          )}
          {!!settings.catalog_document_recovery_issues?.length && (
            <div role="status" className="rounded-2xl bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-900 dark:text-amber-100">
              <p>Beberapa bagian katalog dipulihkan supaya tetap bisa diedit.</p>
              <ul className="mt-1 list-disc pl-4">
                {settings.catalog_document_recovery_issues.map((issue, index) => <li key={`${index}:${issue}`}>{issue}</li>)}
              </ul>
            </div>
          )}

          <p className="sr-only" aria-live="polite">
            {liveAnnouncement}
          </p>

          {/* 4 Studio Tabs */}
          <div className="grid grid-cols-4 gap-1 rounded-2xl bg-[var(--storefront-surface)] p-1">
            {(
              [
                { id: "posisi", label: "Section" },
                { id: "warna", label: "Warna" },
                { id: "model", label: "Font" },
                { id: "brand", label: "Brand" },
              ] as { id: DockTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl py-2 text-xs sm:text-sm font-semibold transition-all ${
                  activeTab === tab.id
                    ? "bg-[var(--storefront-background)] text-[var(--storefront-ink)] shadow-sm"
                    : "text-[var(--storefront-muted)] hover:text-[var(--storefront-ink)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB 1: SECTION & POSISI */}
          {activeTab === "posisi" && (
            <div className="space-y-4">
              {isCanvasSandbox && (
                <Link
                  href="/canvas/products/new"
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--storefront-accent)] px-4 py-3 text-sm font-semibold text-white hover:opacity-90"
                >
                  <Plus className="h-4 w-4" />
                  Tambah produk
                </Link>
              )}

              {/* Active Sections */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[var(--storefront-muted)]">
                  <span>Section ({sectionOrder.length})</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={sectionHistory.past.length === 0}
                      onClick={handleUndoSection}
                      aria-label="Undo"
                      className="rounded-lg bg-[var(--storefront-surface)] p-1.5 text-[var(--storefront-ink)] disabled:opacity-30"
                    >
                      <Undo2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={sectionHistory.future.length === 0}
                      onClick={handleRedoSection}
                      aria-label="Redo"
                      className="rounded-lg bg-[var(--storefront-surface)] p-1.5 text-[var(--storefront-ink)] disabled:opacity-30"
                    >
                      <Redo2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleLoadShowcaseSections}
                      className="rounded-full bg-[var(--storefront-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--storefront-accent)]"
                    >
                      Lengkap
                    </button>
                    {sectionOrder.length > 1 && (
                      <button
                        type="button"
                        onClick={handleResetHeroOnly}
                        className="rounded-full bg-[var(--storefront-surface)] px-2.5 py-1 text-xs font-semibold text-rose-500"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>
                <DndContext
                  sensors={sectionSensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleSectionDragEnd}
                >
                  <SortableContext
                    items={sectionOrder}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="space-y-1.5">
                      {sectionOrder.map((secId, idx) => (
                        <SortableSectionRow
                          key={secId}
                          id={secId}
                          index={idx}
                          total={sectionOrder.length}
                          onMoveUp={() => handleSectionOrderChange("move-up", secId)}
                          onMoveDown={() => handleSectionOrderChange("move-down", secId)}
                          onHide={() => handleToggleSectionVisibility(secId, false)}
                          onRemove={() => handleRemoveSection(secId)}
                        />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
                {hiddenSectionOrder.length > 0 && (
                  <div className="space-y-1.5 border-t border-[var(--storefront-line)] pt-3" aria-label="Section disembunyikan">
                    <p className="text-xs font-semibold text-[var(--storefront-muted)]">Disembunyikan</p>
                    {hiddenSectionOrder.map((sectionId) => (
                      <div key={sectionId} className="flex items-center justify-between gap-2 rounded-2xl bg-[var(--storefront-surface)] px-3 py-1.5 text-sm">
                        <span className="min-w-0 truncate font-medium">{SECTION_LABELS[sectionId] || sectionId}</span>
                        <button
                          type="button"
                          onClick={() => handleToggleSectionVisibility(sectionId, true)}
                          aria-label={`Tampilkan ${SECTION_LABELS[sectionId] || sectionId}`}
                          className="touch-target inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[var(--storefront-accent)] hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Tampilkan
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add section controls use a full touch target and one clear label. */}
              {availableToAdd.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[var(--storefront-muted)]">
                    Tambah section
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {availableToAdd.map((sec) => (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => handleAddSection(sec.id)}
                        className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[var(--storefront-line)] bg-[var(--storefront-surface)] px-3 py-2 text-left text-sm font-semibold text-[var(--storefront-ink)] transition-colors hover:border-[var(--storefront-accent)] hover:bg-[var(--storefront-background)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--storefront-accent)]"
                      >
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--storefront-background)] text-[var(--storefront-accent)]" aria-hidden="true">
                          <Plus className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 truncate">{sec.title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Hero Positioning & Model */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[var(--storefront-muted)]">
                  Model Hero
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {HERO_STYLES.map((hero) => {
                    const active = activeTheme.hero_style === hero.id;
                    return (
                      <button
                        key={hero.id}
                        type="button"
                        onClick={() => updateTheme({ hero_style: hero.id })}
                        className={`rounded-xl px-2 py-2 text-xs font-semibold text-center transition-all ${
                          active
                            ? "bg-[var(--storefront-accent)] text-white"
                            : "bg-[var(--storefront-surface)] text-[var(--storefront-ink)] hover:brightness-95"
                        }`}
                      >
                        {hero.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: WARNA */}
          {activeTab === "warna" && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-[var(--storefront-muted)]">
                  <span>Palet</span>
                  <span className="text-xs text-[var(--storefront-accent)]">
                    {activeTheme.custom_colors?.enabled
                      ? "Custom"
                      : COLOR_SWATCHES.find(
                          (c) => c.id === activeTheme.color_theme
                        )?.label || activeTheme.color_theme}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--storefront-surface)] p-2.5">
                  {COLOR_SWATCHES.map((swatch) => {
                    const active =
                      !activeTheme.custom_colors?.enabled &&
                      activeTheme.color_theme === swatch.id;
                    return (
                      <button
                        key={swatch.id}
                        type="button"
                        onClick={() => handleUpdateColorSwatch(swatch.id)}
                        title={swatch.label}
                        aria-label={swatch.label}
                        className={`relative flex h-8 w-8 items-center justify-center rounded-full transition-transform hover:scale-110 ${
                          active
                            ? "ring-2 ring-[var(--storefront-ink)] scale-110"
                            : ""
                        }`}
                        style={{ backgroundColor: swatch.hex }}
                      >
                        {active && (
                          <Check className="h-4 w-4 text-white stroke-[3]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Brand Palette Builder */}
              <div className="space-y-2.5 rounded-2xl bg-[var(--storefront-surface)] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--storefront-muted)]">
                    Warna Kustom
                  </span>
                  {activeTheme.custom_colors?.enabled && (
                    <button
                      type="button"
                      onClick={() => {
                        setColorDrafts({});
                        updateTheme({ custom_colors: undefined });
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--storefront-accent)] hover:underline"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { key: "accent", label: "Aksen" },
                      { key: "bg", label: "Latar" },
                      { key: "surface", label: "Kartu" },
                      { key: "ink", label: "Teks" },
                    ] as {
                      key: "accent" | "bg" | "surface" | "ink";
                      label: string;
                    }[]
                  ).map((item) => {
                    const hexVal = currentCustomColors[item.key];
                    return (
                      <label
                        key={item.key}
                        className="flex min-w-0 items-center gap-2 rounded-xl bg-[var(--storefront-background)] p-2 cursor-pointer"
                      >
                        <input
                          type="color"
                          value={hexVal}
                          onChange={(e) =>
                            handleUpdateCustomColor(item.key, e.target.value)
                          }
                          className="h-6 w-6 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold truncate">
                            {item.label}
                          </p>
                          <input
                            type="text"
                            value={colorDrafts[item.key] ?? hexVal}
                            onChange={(e) => handleColorDraftChange(item.key, e.target.value)}
                            onBlur={() => setColorDrafts((current) => ({ ...current, [item.key]: currentCustomColors[item.key] }))}
                            aria-label={`${item.label} dalam hex`}
                            maxLength={7}
                            spellCheck={false}
                            className="w-full min-w-0 bg-transparent font-mono text-xs uppercase text-[var(--storefront-muted)] outline-none focus:text-[var(--storefront-ink)]"
                          />
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: MODEL & FONT */}
          {activeTab === "model" && (
            <div className="space-y-4">
              {/* Catalog Layout Mode */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--storefront-muted)]">
                  <LayoutGrid className="h-3.5 w-3.5 text-[var(--storefront-accent)]" />
                  <span>Layout</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SCROLL_MODES.map((mode) => {
                    const active =
                      (settings.catalog_layout || activeTheme.catalog_layout) ===
                      mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => handleUpdateScrollMode(mode.id, mode.cols)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                          active
                            ? "bg-[var(--storefront-accent)] text-white"
                            : "bg-[var(--storefront-surface)] text-[var(--storefront-ink)] hover:brightness-95"
                        }`}
                      >
                        {mode.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Card Style */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[var(--storefront-muted)]">
                  Kartu
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {CARD_STYLES.map((card) => {
                    const active = activeTheme.card_style === card.id;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => updateTheme({ card_style: card.id })}
                        className={`rounded-xl px-2 py-2 text-xs font-semibold text-center transition-all ${
                          active
                            ? "bg-[var(--storefront-accent)] text-white"
                            : "bg-[var(--storefront-surface)] text-[var(--storefront-ink)] hover:brightness-95"
                        }`}
                      >
                        {card.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Font Heading */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--storefront-muted)]">
                  <Type className="h-3.5 w-3.5 text-[var(--storefront-accent)]" />
                  <span>Font Judul</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {HEADING_FONTS.map((font) => {
                    const active = activeTheme.font_heading === font.id;
                    return (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() => updateTheme({ font_heading: font.id })}
                        className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                          active
                            ? "bg-[var(--storefront-accent)] text-white"
                            : "bg-[var(--storefront-surface)] text-[var(--storefront-ink)] hover:brightness-95"
                        }`}
                      >
                        {font.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Font Body & Align */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[var(--storefront-muted)]">
                    Font Teks
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {BODY_FONTS.map((font) => {
                      const active = activeTheme.font_body === font.id;
                      return (
                        <button
                          key={font.id}
                          type="button"
                          onClick={() => updateTheme({ font_body: font.id })}
                          className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all ${
                            active
                              ? "bg-[var(--storefront-accent)] text-white"
                              : "bg-[var(--storefront-surface)] text-[var(--storefront-ink)] hover:brightness-95"
                          }`}
                        >
                          {font.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[var(--storefront-muted)]">
                    Rata Hero
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: "left", label: "Kiri" },
                        { id: "center", label: "Tengah" },
                      ] as const
                    ).map((al) => {
                      const active = (activeTheme.hero_align || "left") === al.id;
                      return (
                        <button
                          key={al.id}
                          type="button"
                          onClick={() => updateTheme({ hero_align: al.id })}
                          className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all ${
                            active
                              ? "bg-[var(--storefront-accent)] text-white"
                              : "bg-[var(--storefront-surface)] text-[var(--storefront-ink)] hover:brightness-95"
                          }`}
                        >
                          {al.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[var(--storefront-muted)]">
                    Skala Judul
                  </p>
                  <div className="grid grid-cols-4 gap-1">
                    {HEADING_SCALES.map((sc) => {
                      const active =
                        (activeTheme.heading_scale || "lg") === sc.id;
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => updateTheme({ heading_scale: sc.id })}
                          className={`rounded-xl py-1.5 text-xs font-semibold text-center transition-all ${
                            active
                              ? "bg-[var(--storefront-accent)] text-white"
                              : "bg-[var(--storefront-surface)] text-[var(--storefront-ink)] hover:brightness-95"
                          }`}
                        >
                          {sc.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[var(--storefront-muted)]">
                    Skala Teks
                  </p>
                  <div className="grid grid-cols-3 gap-1">
                    {BODY_SCALES.map((sc) => {
                      const active = (activeTheme.body_scale || "md") === sc.id;
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => updateTheme({ body_scale: sc.id })}
                          className={`rounded-xl py-1.5 text-xs font-semibold text-center transition-all ${
                            active
                              ? "bg-[var(--storefront-accent)] text-white"
                              : "bg-[var(--storefront-surface)] text-[var(--storefront-ink)] hover:brightness-95"
                          }`}
                        >
                          {sc.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Sample Presets */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[var(--storefront-muted)]">
                  Preset
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_OPTIONS.map((preset) => {
                    const active = settings.industry_preset === preset.id;
                    const loading = applyingPreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        disabled={applyingPreset !== null}
                        onClick={() => void handleApplyPreset(preset.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                          active
                            ? "bg-[var(--storefront-accent)] text-white"
                            : "bg-[var(--storefront-surface)] text-[var(--storefront-ink)] hover:brightness-95"
                        }`}
                      >
                        {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: BRAND */}
          {activeTab === "brand" && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--storefront-muted)]">
                  Nama Brand
                </label>
                <input
                  type="text"
                  value={settings.store_name || ""}
                  onChange={(e) =>
                    saveEditorSettings({
                      ...settings,
                      store_name: e.target.value,
                    })
                  }
                  placeholder="Brand Kamu"
                  className="w-full rounded-xl bg-[var(--storefront-surface)] px-3 py-2.5 text-sm font-semibold focus:outline-none focus:ring-1 focus:ring-[var(--storefront-accent)]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="canvas-seller-whatsapp" className="text-xs font-semibold text-[var(--storefront-muted)]">
                  WhatsApp untuk pesanan
                </label>
                <input
                  id="canvas-seller-whatsapp"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={settings.seller_whatsapp || ""}
                  onChange={(e) =>
                    saveEditorSettings({
                      ...settings,
                      seller_whatsapp: e.target.value,
                    })
                  }
                  placeholder="62812…"
                  aria-describedby="canvas-seller-whatsapp-help"
                  className="w-full rounded-xl bg-[var(--storefront-surface)] px-3 py-3 text-sm font-semibold focus:outline-none focus:ring-1 focus:ring-[var(--storefront-accent)]"
                />
                <p id="canvas-seller-whatsapp-help" className="text-xs leading-5 text-[var(--storefront-muted)]">
                  Pakai kode negara, misalnya 62812… Pesan pembeli dibuka ke nomor ini.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--storefront-muted)]">
                  Judul Hero
                </label>
                <textarea
                  rows={2}
                  value={settings.hero_title || ""}
                  onChange={(e) =>
                    saveEditorSettings({
                      ...settings,
                      hero_title: e.target.value,
                    })
                  }
                  placeholder="Katalog produk brandmu."
                  className="w-full rounded-xl bg-[var(--storefront-surface)] px-3 py-2.5 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-[var(--storefront-accent)]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--storefront-muted)]">
                  Subjudul
                </label>
                <input
                  type="text"
                  value={settings.hero_subtitle || ""}
                  onChange={(e) =>
                    saveEditorSettings({
                      ...settings,
                      hero_subtitle: e.target.value,
                    })
                  }
                  placeholder="Ubah warna, font, tata letak."
                  className="w-full rounded-xl bg-[var(--storefront-surface)] px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-[var(--storefront-accent)]"
                />
              </div>
            </div>
          )}

          {/* Footer Shortcuts */}
          <div className="flex items-center gap-2 pt-2 border-t border-black/[0.05] dark:border-white/[0.08]">
            <Link
              href="/bio"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--storefront-surface)] py-2.5 px-3.5 text-sm font-semibold hover:brightness-95 transition-all"
            >
              <QrCode className="h-4 w-4 text-[var(--storefront-accent)]" />
              <span>Bio</span>
            </Link>
            <button
              type="button"
              onClick={() => openCataloveWhatsApp()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--storefront-accent)] py-2.5 px-3.5 text-sm font-semibold text-white hover:opacity-95 transition-opacity"
            >
              <span>Tanya Paket</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </aside>
      ) : null}
    </div>
  );
}
