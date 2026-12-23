"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CanvasConflictNotice } from "@/components/storefront/CanvasConflictNotice";
import { usePathname, useRouter } from "next/navigation";
import { ArrowDown, ArrowLeft, ArrowUp, BadgeCheck, BadgeDollarSign, Blocks, BookOpen, ChevronDown, CircleHelp, Image, Images, List, ListOrdered, Megaphone, MessageCircle, Plus, ShoppingBag, Sliders, Star, Trash2, Type } from "lucide-react";
import { Navbar } from "@/components/storefront/Navbar";
import { Hero } from "@/components/storefront/Hero";
import { CakeScrollShowcase } from "@/components/storefront/CakeScrollShowcase";
import { CakeCircularCarousel } from "@/components/storefront/CakeCircularCarousel";
import { BrandStory } from "@/components/storefront/BrandStory";
import { Footer } from "@/components/storefront/Footer";
import { RecommendationDrawer } from "@/components/ai/RecommendationDrawer";
import { DiscoveryFeed } from "@/components/storefront/DiscoveryFeed";
import {
  CollectionIndexSection,
  CustomContentSection,
  FaqMinimalSection,
  FeatureComparisonSection,
  FeaturedSplitSection,
  ProcessStepsSection,
  SponsorSlotSection,
  StatementBannerSection,
} from "@/components/storefront/CustomCanvasSections";
import {
  DEFAULT_CANVAS_ORDER,
  DEFAULT_SHOWCASE_ORDER,
  PricingSection,
  openCataloveWhatsApp,
} from "@/components/storefront/PricingSection";
import { ALL_CANVAS_SECTIONS, CANVAS_SECTION_ID_SET } from "@/lib/canvas-section-registry";
import { StickyCard002 } from "@/components/ui/skiper-ui/skiper17";
import { Skiper8 } from "@/components/ui/skiper-ui/skiper8";
import { Category, Product } from "@/types/bakery";
import type {
  BodyScaleOption,
  CanvasSectionId,
  CardStyleOption,
  CatalogLayoutOption,
  FontBodyOption,
  FontHeadingOption,
  HeadingScaleOption,
  HeroStyleOption,
  SectionCustomConfig,
  SectionSpacingOption,
  SectionToneOption,
} from "@/types/catalove";
import { DEFAULT_THEME_CONFIG, INDUSTRY_PRESETS } from "@/lib/data/universal-presets";
import {
  publishCanvasDraft,
  hasSavedCanvasSandbox,
  importSandboxDesignForCurrentStore,
  readCanvasDraft,
  saveCanvasDraft,
  readBusinessSettings,
  saveBusinessSettings,
} from "@/lib/business-settings";
import { cakeService } from "@/lib/services/cake-service";
import { CanvasPreviewSettings, useBusinessSettings } from "@/hooks/useBusinessSettings";
import { useStorefrontEditorAccess } from "@/hooks/useStorefrontEditorAccess";
import {
  getAvailableCanvasSections,
  hasUnpublishedCanvasOrder,
  publishCanvasSectionOrder,
  recoverCanvasSectionOrder,
  updateCanvasSectionOrder,
} from "@/lib/canvas-sections";
import { getAllowedStorefrontSections, getStorefrontSectionOrder } from "@/lib/storefront-sections";
import { getStoreSlugFromPath, isCanvasSandboxPath, isTenantStorefrontPath } from "@/lib/store-routing";

const SECTION_TITLE_MAP: Record<CanvasSectionId, string> = ALL_CANVAS_SECTIONS.reduce(
  (acc, item) => {
    acc[item.id] = item.title;
    return acc;
  },
  {} as Record<CanvasSectionId, string>
);

const VALID_SECTION_IDS = CANVAS_SECTION_ID_SET;

const SECTION_ICON_MAP = {
  hero: Type,
  feed: ShoppingBag,
  featured_split: Star,
  collection_index: List,
  statement_banner: Type,
  lookbook: BookOpen,
  showcase: Image,
  carousel: Images,
  process_steps: ListOrdered,
  feature_comparison: BadgeCheck,
  sponsor_slot: Megaphone,
  faq_minimal: CircleHelp,
  pricing: BadgeDollarSign,
  cta: MessageCircle,
  custom_content: Blocks,
} satisfies Record<CanvasSectionId, typeof Type>;

function assertNeverCanvasSection(sectionId: never): never {
  throw new Error(`Missing Canvas renderer for section: ${sectionId}`);
}

const HERO_MODELS: { id: HeroStyleOption; label: string }[] = [
  { id: "split_dynamic", label: "Split Kanan" },
  { id: "split_reverse", label: "Split Kiri" },
  { id: "minimal_center", label: "Center" },
  { id: "bento_grid", label: "Bento" },
  { id: "rotating_showcase", label: "Showcase" },
];

const FEED_MODELS: {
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

const CARD_MODELS: { id: CardStyleOption; label: string }[] = [
  { id: "clean_flat", label: "Flat" },
  { id: "minimal_mono", label: "Mono" },
  { id: "modern_glass", label: "Surface" },
  { id: "bordered_clay", label: "Border" },
];

const HEADING_FONT_OPTIONS: { id: FontHeadingOption; label: string }[] = [
  { id: "playfair", label: "Playfair" },
  { id: "cormorant", label: "Cormorant" },
  { id: "syne", label: "Syne" },
  { id: "space_grotesk", label: "Space" },
  { id: "outfit", label: "Outfit" },
  { id: "jakarta", label: "Jakarta" },
  { id: "inter", label: "Inter" },
];

const BODY_FONT_OPTIONS: { id: FontBodyOption; label: string }[] = [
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

const TONE_OPTIONS: { id: SectionToneOption; label: string }[] = [
  { id: "default", label: "Latar" },
  { id: "surface", label: "Surface" },
  { id: "accent", label: "Aksen" },
  { id: "ink", label: "Gelap" },
];

const SPACING_OPTIONS: { id: SectionSpacingOption; label: string }[] = [
  { id: "compact", label: "Rapat" },
  { id: "normal", label: "Normal" },
  { id: "spacious", label: "Lega" },
];

const TONE_WRAPPER_CLASS: Record<SectionToneOption, string> = {
  default: "bg-[var(--storefront-background)] text-[var(--storefront-ink)]",
  surface: "bg-[var(--storefront-surface)] text-[var(--storefront-ink)]",
  accent: "bg-[var(--storefront-accent)] text-white",
  ink: "bg-stone-950 text-stone-50 dark:bg-black dark:text-stone-50",
};

const TONE_CSS_OVERRIDES: Record<SectionToneOption, React.CSSProperties | undefined> = {
  default: undefined,
  surface: undefined,
  accent: {
    "--storefront-ink": "#FFFFFF",
    "--storefront-line": "rgba(255, 255, 255, 0.28)",
  } as React.CSSProperties,
  ink: {
    "--storefront-ink": "#FAF8F5",
    "--storefront-line": "rgba(255, 255, 255, 0.22)",
  } as React.CSSProperties,
};

const SPACING_WRAPPER_CLASS: Record<SectionSpacingOption, string> = {
  compact: "py-8 sm:py-12",
  normal: "py-14 sm:py-20",
  spacious: "py-20 sm:py-28",
};

export default function HomePage() {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const isTenantStorefront = isTenantStorefrontPath(pathname);
  const isCanvasSandbox = isCanvasSandboxPath(pathname);
  const canEditStorefront = useStorefrontEditorAccess();
  const [isQuizOpen, setIsQuizOpen] = useState(false);
  const [isCanvasMode, setIsCanvasMode] = useState(false);
  const settings = useBusinessSettings(isCanvasMode);
  const readEditorSettings = () => (isTenantStorefrontPath(pathname) ? readCanvasDraft() : null) ?? readBusinessSettings();
  const saveEditorSettings = isTenantStorefrontPath(pathname) ? saveCanvasDraft : saveBusinessSettings;

  const [hasSandboxDesign, setHasSandboxDesign] = useState(false);
  const [importingDesign, setImportingDesign] = useState(false);
  const [canvasImportMessage, setCanvasImportMessage] = useState("");
  useEffect(() => {
    if (isCanvasMode && isTenantStorefront) setHasSandboxDesign(hasSavedCanvasSandbox());
  }, [isCanvasMode, isTenantStorefront]);

  async function importSandboxDesign() {
    if (importingDesign) return;
    if (readCanvasDraft() && !window.confirm("Ganti pengaturan desain draft ini dengan desain dari mode coba?")) return;
    setImportingDesign(true);
    try {
      const imported = await importSandboxDesignForCurrentStore();
      if (!imported) throw new Error("Draft unavailable");
      setCanvasImportMessage("Desain mode coba disalin ke draft. Periksa hasilnya sebelum menerapkan.");
    } catch {
      setCanvasImportMessage("Desain belum disalin. Muat ulang katalog dan coba lagi.");
    } finally {
      setImportingDesign(false);
    }
  }

  const [canvasConflict, setCanvasConflict] = useState(false);
  useEffect(() => {
    const showConflict = () => setCanvasConflict(true);
    window.addEventListener("catalove-canvas-publish-conflict", showConflict);
    return () => window.removeEventListener("catalove-canvas-publish-conflict", showConflict);
  }, []);
  const [syncStatus, setSyncStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [products, setProducts] = useState<Product[]>(() =>
    pathname === "/" || isCanvasSandbox ? INDUSTRY_PRESETS.general.products : []
  );
  const [categories, setCategories] = useState<Category[]>(() =>
    pathname === "/" || isCanvasSandbox ? INDUSTRY_PRESETS.general.categories : []
  );

  useEffect(() => {
    const onSaving = () => setSyncStatus("saving");
    const onOk = () => setSyncStatus("saved");
    const onError = () => setSyncStatus("error");
    window.addEventListener("catalove-settings-sync-saving", onSaving);
    window.addEventListener("catalove-settings-sync-ok", onOk);
    window.addEventListener("catalove-settings-sync-error", onError);
    return () => {
      window.removeEventListener("catalove-settings-sync-saving", onSaving);
      window.removeEventListener("catalove-settings-sync-ok", onOk);
      window.removeEventListener("catalove-settings-sync-error", onError);
    };
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const requestedCanvasMode = params.get("canvas") === "1" || window.location.hash === "#canvas";
      if (pathname === "/" && requestedCanvasMode) {
        router.replace("/canvas");
        return;
      }
      setIsCanvasMode(isCanvasSandbox ? true : requestedCanvasMode && canEditStorefront);
    }

    const handleToggleCanvas = (e: Event) => {
      if (!canEditStorefront) return;
      if (pathname === "/") {
        router.push("/canvas");
        return;
      }
      const detail = (e as CustomEvent<{ open?: boolean }>).detail;
      if (typeof detail?.open === "boolean") {
        setIsCanvasMode(detail.open);
      } else {
        setIsCanvasMode((prev) => !prev);
      }
    };

    window.addEventListener("catalove-toggle-canvas", handleToggleCanvas);
    return () => {
      window.removeEventListener("catalove-toggle-canvas", handleToggleCanvas);
    };
  }, [canEditStorefront, isCanvasSandbox, pathname, router]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(
      new CustomEvent("catalove-canvas-state", {
        detail: { active: isCanvasMode },
      })
    );
  }, [isCanvasMode]);

  useEffect(() => {
    let active = true;
    const loadCatalog = async () => {
      const catalog = pathname === "/" || isCanvasSandbox
        ? await cakeService.ensureMarketingDemoCatalog()
        : {
            products: await cakeService.getProducts({ includeInactive: false }),
            categories: await cakeService.getCategories(),
          };
      if (!active) return;
      setProducts(catalog.products.filter((p) => p.is_active));
      setCategories(catalog.categories);
    };

    loadCatalog();

    const handleCatalogUpdate = () => {
      loadCatalog();
    };

    window.addEventListener("catalove-catalog-updated", handleCatalogUpdate);
    window.addEventListener("catalove-settings-change", handleCatalogUpdate);
    window.addEventListener("storage", handleCatalogUpdate);

    return () => {
      active = false;
      window.removeEventListener("catalove-catalog-updated", handleCatalogUpdate);
      window.removeEventListener("catalove-settings-change", handleCatalogUpdate);
      window.removeEventListener("storage", handleCatalogUpdate);
    };
  }, [pathname, isCanvasSandbox]);

  const stickyCards = useMemo(() => {
    const storyChapters = [
      {
        chapter: "01 · Tampil Rapi",
        storyLine: "Satu link katalog yang bersih untuk semua produk & varian.",
      },
      {
        chapter: "02 · Kendali Penuh",
        storyLine: "Ganti warna, font, dan urutan section sendiri di Canvas Mode.",
      },
      {
        chapter: "03 · Info Jelas",
        storyLine: "Harga, pilihan varian, dan status siap/PO tampil rapi.",
      },
      {
        chapter: "04 · Lanjut Chat",
        storyLine: "Pembeli pilih item lalu teruskan ke WhatsApp atau link tokomu.",
      },
    ];

    return products
      .filter((p) => p.is_active && p.images?.length > 0)
      .slice(0, 5)
      .map((p, index) => {
        const story = pathname === "/" ? storyChapters[index] : undefined;
        return {
          id: p.id,
          image:
            p.images.find((img) => img.is_primary)?.storage_path ||
            p.images[0]?.storage_path,
          title: p.name,
          subtitle: p.category?.name || "",
          chapter: story?.chapter,
          storyLine: story?.storyLine,
          price: p.base_price,
          slug: p.slug,
          leadTime: p.minimum_lead_time_days,
          alt: p.name,
        };
      });
  }, [products, pathname]);

  const activeTheme = useMemo(
    () => ({
      ...DEFAULT_THEME_CONFIG,
      ...(settings.theme_config || {}),
    }),
    [settings.theme_config]
  );

  // Beranda uses full showcase order; Mode Kanvas starts clean from Hero only (canvas_draft_order)
  const hasUnpublishedSections = useMemo(() => {
    const allowedSections = getAllowedStorefrontSections(pathname, ALL_CANVAS_SECTIONS);
    return hasUnpublishedCanvasOrder(
      activeTheme,
      new Set(allowedSections.map((section) => section.id)),
      DEFAULT_CANVAS_ORDER
    );
  }, [pathname, activeTheme]);

  const canvasDraftRecovery = useMemo(() => {
    const allowedSections = getAllowedStorefrontSections(pathname, ALL_CANVAS_SECTIONS);
    return recoverCanvasSectionOrder(
      activeTheme.canvas_draft_order,
      new Set(allowedSections.map((section) => section.id)),
      DEFAULT_CANVAS_ORDER,
      activeTheme.hidden_sections
    );
  }, [pathname, activeTheme.canvas_draft_order, activeTheme.hidden_sections]);

  const allowedCanvasSections = useMemo(
    () => getAllowedStorefrontSections(pathname, ALL_CANVAS_SECTIONS),
    [pathname]
  );

  const availableCanvasToAdd = useMemo(
    () => getAvailableCanvasSections(canvasDraftRecovery.sections, allowedCanvasSections),
    [canvasDraftRecovery.sections, allowedCanvasSections]
  );

  const handleCanvasSectionAction = (
    action: "add" | "remove" | "move-up" | "move-down",
    id: CanvasSectionId
  ) => {
    const latest = readEditorSettings();
    const theme = { ...DEFAULT_THEME_CONFIG, ...(latest.theme_config || {}) };
    const allowedIds = new Set(allowedCanvasSections.map((s) => s.id));
    const updatedTheme = updateCanvasSectionOrder(
      theme,
      action,
      id,
      allowedIds,
      DEFAULT_CANVAS_ORDER
    );
    saveEditorSettings({
      ...latest,
      theme_config: {
        ...updatedTheme,
      },
    });
  };

  const activeSections: CanvasSectionId[] = useMemo(() => {
    if (isCanvasMode || isCanvasSandbox) {
      return canvasDraftRecovery.sections;
    }
    if (pathname === "/") {
      return DEFAULT_SHOWCASE_ORDER;
    }
    return getStorefrontSectionOrder(
      pathname,
      activeTheme.section_order,
      VALID_SECTION_IDS,
      DEFAULT_SHOWCASE_ORDER,
      activeTheme.hidden_sections
    );
  }, [
    isCanvasMode,
    isCanvasSandbox,
    pathname,
    canvasDraftRecovery.sections,
    activeTheme.section_order,
    activeTheme.hidden_sections,
  ]);

  const updateTheme = (patch: Partial<typeof activeTheme>) => {
    const latest = readEditorSettings();
    const latestTheme = { ...DEFAULT_THEME_CONFIG, ...(latest.theme_config || {}) };
    saveEditorSettings({
      ...latest,
      theme_config: {
        ...latestTheme,
        ...patch,
      },
    });
  };

  const updateSectionMeta = (
    id: CanvasSectionId,
    patch: Partial<SectionCustomConfig>
  ) => {
    const latestTheme = {
      ...DEFAULT_THEME_CONFIG,
      ...(readEditorSettings().theme_config || {}),
    };
    const currentConfigs = latestTheme.section_configs || {};
    updateTheme({
      section_configs: {
        ...currentConfigs,
        [id]: {
          ...(currentConfigs[id] || {}),
          ...patch,
        },
      },
    });
  };

  const [publishingCanvas, setPublishingCanvas] = useState(false);

  const applyCanvasToStorefront = async () => {
    if (publishingCanvas) return;
    setPublishingCanvas(true);
    setCanvasConflict(false);
    try {
      const storeSlug = getStoreSlugFromPath(pathname);
      const latest = readEditorSettings();
      const latestTheme = { ...DEFAULT_THEME_CONFIG, ...(latest.theme_config || {}) };
      const allowedIds = new Set(
        getAllowedStorefrontSections(pathname, ALL_CANVAS_SECTIONS).map(
          (section) => section.id
        )
      );
      const saved = await publishCanvasDraft(
        latest,
        publishCanvasSectionOrder(latestTheme, allowedIds, DEFAULT_CANVAS_ORDER),
        storeSlug
      );
      if (saved) setIsCanvasMode(false);
    } finally {
      setPublishingCanvas(false);
    }
  };

  const activeCatalogLayout =
    settings.catalog_layout || activeTheme.catalog_layout || "pinterest_masonry";

  const renderSectionContent = (id: CanvasSectionId) => {
    switch (id) {
      case "hero":
        return (
          <Hero
            products={products}
            onOpenQuiz={() => setIsQuizOpen(true)}
            isCanvasMode={isCanvasMode}
            onToggleCanvasMode={() => setIsCanvasMode((v) => !v)}
          />
        );
      case "feed":
        return (
          <DiscoveryFeed
            products={products}
            categories={categories}
            isCanvasMode={isCanvasMode}
            canEditProductData={!isCanvasSandbox}
          />
        );
      case "featured_split":
        return (
          <FeaturedSplitSection
            products={products}
            isCanvasMode={isCanvasMode}
          />
        );
      case "collection_index":
        return (
          <CollectionIndexSection
            products={products}
            isCanvasMode={isCanvasMode}
          />
        );
      case "statement_banner":
        return <StatementBannerSection isCanvasMode={isCanvasMode} />;
      case "pricing":
        return (
          <PricingSection
            isCanvasMode={isCanvasMode}
            onEnableCanvasMode={() => setIsCanvasMode(true)}
          />
        );
      case "lookbook":
        if (stickyCards.length <= 1) {
          return isCanvasMode ? (
            <div className="py-10 text-center text-xs opacity-70">
              Lookbook Sticky (perlu minimal 2 produk aktif)
            </div>
          ) : null;
        }
        return (
          <section aria-labelledby="featured-cakes-title">
            <div className="mx-auto max-w-3xl px-4 pb-4 sm:px-8 text-center space-y-2">
              {pathname === "/" && (
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--storefront-accent)]">
                  01 · Fitur &amp; Alur
                </p>
              )}
              <h2
                id="featured-cakes-title"
                className="font-serif text-2xl font-medium text-[var(--storefront-ink)] sm:text-5xl"
              >
                {pathname === "/" ? "Dirancang untuk alur jualanmu." : "Lookbook"}
              </h2>
            </div>
            <StickyCard002 cards={stickyCards} />
          </section>
        );
      case "showcase":
        return <CakeScrollShowcase products={products} />;
      case "carousel":
        return (
          <section aria-labelledby="scroll-cakes-title">
            <div className="mx-auto max-w-[1600px] px-4 pb-4 sm:px-8 lg:px-12">
              <div className="flex flex-wrap items-end justify-between gap-4 min-w-0">
                <div className="space-y-1.5 min-w-0">
                  {pathname === "/" && (
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--storefront-accent)]">
                      03 · Galeri Interaktif
                    </p>
                  )}
                  <h2
                    id="scroll-cakes-title"
                    className="font-serif text-2xl font-medium text-[var(--storefront-ink)] sm:text-5xl"
                  >
                    {pathname === "/" ? "Geser Koleksi" : settings.showcase_title || "Lookbook"}
                  </h2>
                </div>
                <Link
                  href="/catalog"
                  className="touch-target inline-flex items-center border-b border-black/[0.08] dark:border-white/[0.12] text-sm font-medium text-[var(--storefront-ink)] transition-colors hover:text-[var(--storefront-accent)]"
                >
                  {pathname === "/" ? "Semua Sample" : settings.showcase_link_text || "Katalog"}
                </Link>
              </div>
            </div>
            <CakeCircularCarousel products={products} variant="gallery" />
          </section>
        );
      case "process_steps":
        return <ProcessStepsSection isCanvasMode={isCanvasMode} />;
      case "feature_comparison":
        return <FeatureComparisonSection isCanvasMode={isCanvasMode} />;
      case "sponsor_slot":
        return <SponsorSlotSection isCanvasMode={isCanvasMode} />;
      case "faq_minimal":
        return <FaqMinimalSection isCanvasMode={isCanvasMode} />;
      case "cta":
        return <BrandStory isCanvasMode={isCanvasMode} />;
      case "custom_content":
        return <CustomContentSection isCanvasMode={isCanvasMode} />;
      default:
        return assertNeverCanvasSection(id);
    }
  };

  return (
    <CanvasPreviewSettings.Provider value={isTenantStorefront && isCanvasMode ? settings : null}>
    <div className="flex flex-col min-h-screen overflow-x-hidden">
      <Skiper8 products={products} />

      <Navbar onOpenQuiz={() => setIsQuizOpen(true)} />

      {/* Top Canvas Mode Banner Bar */}
      {isCanvasSandbox && !isCanvasMode && (
        <div className="sticky top-16 sm:top-[4.5rem] z-30 border-b border-black/[0.05] dark:border-white/[0.08] bg-[var(--storefront-surface)]/95 backdrop-blur-md px-3.5 py-2.5 sm:px-8">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--storefront-background)] px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-[var(--storefront-ink)] hover:brightness-95"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Beranda</span>
            </Link>
            <button
              type="button"
              onClick={() => setIsCanvasMode(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--storefront-accent)] px-4 py-1.5 text-xs sm:text-sm font-semibold text-white hover:opacity-95"
            >
              <Sliders className="h-4 w-4" />
              <span>Edit Canvas</span>
            </button>
          </div>
        </div>
      )}

      {isCanvasMode && (
        <div className="sticky top-16 sm:top-[4.5rem] z-30 border-b border-black/[0.05] dark:border-white/[0.08] bg-[var(--storefront-surface)]/95 backdrop-blur-md px-3.5 py-2.5 sm:px-8">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2.5">
            <div className="flex min-w-0 items-center gap-2.5 text-xs sm:text-sm font-medium text-[var(--storefront-ink)]">
              <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-[var(--storefront-accent)]" />
              <div className="min-w-0">
                <span className="font-semibold">Canvas Mode</span>
                <span className="ml-1.5 opacity-75">· {activeSections.length} section</span>
                {isTenantStorefront && (
                  <span className={`ml-2 text-xs font-semibold ${hasUnpublishedSections ? "text-amber-700 dark:text-amber-300" : "opacity-70"}`} role="status">
                    {hasUnpublishedSections ? "Draft belum publik" : "Publik"}
                    {syncStatus === "saving"
                      ? " · Menyimpan"
                      : syncStatus === "error"
                        ? " · Gagal simpan"
                        : syncStatus === "saved"
                          ? " · Tersimpan"
                          : ""}
                  </span>
                )}
                {canvasDraftRecovery.recovered && (
                  <span className="block text-xs opacity-75">
                    Susunan lama dipulihkan.
                  </span>
                )}
              </div>
            </div>
            {isTenantStorefront && canEditStorefront && hasSandboxDesign && (
              <div className="space-y-1">
                <button type="button" className="text-sm font-semibold underline" disabled={importingDesign} onClick={() => void importSandboxDesign()}>
                  {importingDesign ? "Menyalin…" : "Pakai Desain dari Mode Coba"}
                </button>
                {canvasImportMessage && <p role="status" className="text-sm">{canvasImportMessage}</p>}
              </div>
            )}
            {canvasConflict && <CanvasConflictNotice onResolved={() => {
              setCanvasConflict(false);
              setSyncStatus("idle");
            }} />}
            <div className="flex flex-wrap items-center gap-2">
              {isTenantStorefront && syncStatus === "error" && (
                <button
                  type="button"
                  onClick={() => void applyCanvasToStorefront()}
                  className="rounded-full bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-200 hover:opacity-90"
                >
                  Coba lagi
                </button>
              )}
              {isTenantStorefront && (
                <button
                  type="button"
                  onClick={() => void applyCanvasToStorefront()}
                  disabled={publishingCanvas}
                  className="rounded-full bg-[var(--color-surface-tint)] px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-[var(--storefront-accent)] hover:opacity-90"
                >
                  {publishingCanvas ? "Menerapkan…" : "Terapkan"}
                </button>
              )}
              {isCanvasSandbox && (
                <Link
                  href="/admin/checkout"
                  className="text-sm font-semibold text-[var(--storefront-accent)] underline underline-offset-4"
                >
                  Lihat Pro Rp47.000/bulan
                </Link>
              )}
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event("catalove-open-customizer"))}
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[var(--storefront-background)] px-3.5 text-xs font-semibold text-[var(--storefront-ink)] hover:brightness-95 sm:text-sm"
              >
                <Sliders className="h-4 w-4" aria-hidden="true" />
                Gaya
              </button>
              <button
                type="button"
                onClick={() => openCataloveWhatsApp()}
                className="rounded-full bg-[var(--storefront-accent)] px-4 py-1.5 text-xs sm:text-sm font-semibold text-white hover:opacity-95"
              >
                Tanya Paket
              </button>
              <button
                type="button"
                onClick={() => setIsCanvasMode(false)}
                className="rounded-full bg-[var(--storefront-background)] px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-[var(--storefront-ink)] hover:brightness-95"
              >
                Preview
              </button>
            </div>
          </div>
        </div>
      )}

      <main id="main-content" className="flex-1 min-w-0">
        {activeSections.map((sectionId, idx) => {
          const content = renderSectionContent(sectionId);
          if (!content) return null;

          const secCfg = activeTheme.section_configs?.[sectionId];
          const tone: SectionToneOption = secCfg?.tone || "default";
          const spacing: SectionSpacingOption = secCfg?.spacing || "normal";
          const managesOwnPadding = sectionId === "hero" || sectionId === "showcase";

          const toneClass = TONE_WRAPPER_CLASS[tone];
          const toneStyle = TONE_CSS_OVERRIDES[tone];
          const spacingClass = managesOwnPadding ? "" : SPACING_WRAPPER_CLASS[spacing];

          if (!isCanvasMode) {
            return (
              <div
                key={sectionId}
                style={toneStyle}
                className={`${toneClass} ${spacingClass} transition-colors`}
              >
                {content}
              </div>
            );
          }

          const stepNum = String(idx + 1).padStart(2, "0");

          return (
            <div
              key={sectionId}
              id={`canvas-section-${sectionId}`}
              className="border-b border-black/[0.04] dark:border-white/[0.06]"
            >
              {/* Slim Full-Width Canvas Control Header */}
              <div className="bg-[var(--storefront-surface)] px-3.5 sm:px-8 py-2.5">
                <div className="mx-auto max-w-[1600px] flex flex-wrap items-center justify-between gap-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-3 min-w-0">
                    <span className="text-sm font-semibold text-[var(--storefront-ink)]">
                      {stepNum} · {SECTION_TITLE_MAP[sectionId]}
                    </span>
                  </div>

                  {/* Per-Section Style & Tone Controls */}
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <details className="group relative inline-block min-w-0">
                      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center rounded-lg border border-black/10 bg-[var(--storefront-background)] px-4 text-sm font-semibold text-[var(--storefront-ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--storefront-accent)] [&::-webkit-details-marker]:hidden">
                        <span>Tampilan</span>
                        <ChevronDown aria-hidden="true" className="ml-2 h-4 w-4 transition-transform group-open:rotate-180" />
                      </summary>
                      <div
                        style={{ width: "min(calc(100vw - 2rem), 48rem)" }}
                        className="absolute right-0 top-full z-40 mt-2 flex max-h-[70vh] max-w-[calc(100vw-2rem)] flex-wrap items-center gap-2 overflow-y-auto rounded-lg border border-black/10 bg-[var(--storefront-background)] p-3 shadow-lg [&_button]:min-h-10 [&_select]:min-h-10"
                      >
                    {sectionId === "hero" && (
                      <>
                        <select
                          aria-label="Pilih Font Heading"
                          value={activeTheme.font_heading}
                          onChange={(e) =>
                            updateTheme({
                              font_heading: e.target.value as FontHeadingOption,
                            })
                          }
                          className="rounded-full bg-[var(--storefront-background)] px-3 py-1.5 text-xs font-semibold text-[var(--storefront-ink)] focus:outline-none"
                        >
                          {HEADING_FONT_OPTIONS.map((f) => (
                            <option key={f.id} value={f.id}>
                              Judul: {f.label}
                            </option>
                          ))}
                        </select>

                        <select
                          aria-label="Pilih Font Body"
                          value={activeTheme.font_body}
                          onChange={(e) =>
                            updateTheme({
                              font_body: e.target.value as FontBodyOption,
                            })
                          }
                          className="rounded-full bg-[var(--storefront-background)] px-3 py-1.5 text-xs font-semibold text-[var(--storefront-ink)] focus:outline-none"
                        >
                          {BODY_FONT_OPTIONS.map((f) => (
                            <option key={f.id} value={f.id}>
                              Teks: {f.label}
                            </option>
                          ))}
                        </select>

                        <div className="inline-flex items-center rounded-full bg-[var(--storefront-background)] p-1">
                          <span className="px-2 text-xs font-medium opacity-65">
                            Judul
                          </span>
                          {HEADING_SCALES.map((sc) => (
                            <button
                              key={sc.id}
                              type="button"
                              onClick={() => updateTheme({ heading_scale: sc.id })}
                              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                                (activeTheme.heading_scale || "lg") === sc.id
                                  ? "bg-[var(--storefront-accent)] text-white"
                                  : "hover:opacity-75"
                              }`}
                            >
                              {sc.label}
                            </button>
                          ))}
                        </div>

                        <div className="inline-flex items-center rounded-full bg-[var(--storefront-background)] p-1">
                          <span className="px-2 text-xs font-medium opacity-65">
                            Teks
                          </span>
                          {BODY_SCALES.map((sc) => (
                            <button
                              key={sc.id}
                              type="button"
                              onClick={() => updateTheme({ body_scale: sc.id })}
                              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                                (activeTheme.body_scale || "md") === sc.id
                                  ? "bg-[var(--storefront-accent)] text-white"
                                  : "hover:opacity-75"
                              }`}
                            >
                              {sc.label}
                            </button>
                          ))}
                        </div>

                        <div className="inline-flex items-center rounded-full bg-[var(--storefront-background)] p-1">
                          {(["left", "center"] as const).map((al) => (
                            <button
                              key={al}
                              type="button"
                              onClick={() => updateTheme({ hero_align: al })}
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                (activeTheme.hero_align || "left") === al
                                  ? "bg-[var(--storefront-accent)] text-white"
                                  : "hover:opacity-75"
                              }`}
                            >
                              {al === "left" ? "Kiri" : "Tengah"}
                            </button>
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-1">
                          {HERO_MODELS.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => updateTheme({ hero_style: m.id })}
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                activeTheme.hero_style === m.id
                                  ? "bg-[var(--storefront-accent)] text-white"
                                  : "bg-[var(--storefront-background)] text-[var(--storefront-ink)] hover:brightness-95"
                              }`}
                            >
                              {m.label}
                            </button>
                          ))}
                        </div>
                      </>
                    )}

                    {sectionId === "feed" && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {FEED_MODELS.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              saveEditorSettings({
                                ...settings,
                                catalog_layout: m.id,
                                theme_config: {
                                  ...activeTheme,
                                  catalog_layout: m.id,
                                  ...(m.cols
                                    ? { catalog_columns_desktop: m.cols }
                                    : {}),
                                },
                              });
                            }}
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              activeCatalogLayout === m.id
                                ? "bg-[var(--storefront-accent)] text-white"
                                : "bg-[var(--storefront-background)] text-[var(--storefront-ink)] hover:brightness-95"
                            }`}
                          >
                            {m.label}
                          </button>
                        ))}
                        {CARD_MODELS.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => updateTheme({ card_style: c.id })}
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              activeTheme.card_style === c.id
                                ? "bg-[var(--storefront-accent)] text-white"
                                : "bg-[var(--storefront-background)] text-[var(--storefront-ink)] hover:brightness-95"
                            }`}
                          >
                            {c.label}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Universal Section Tone Picker */}
                    <div className="inline-flex flex-wrap items-center rounded-full bg-[var(--storefront-background)] p-1">
                      {TONE_OPTIONS.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() =>
                            updateSectionMeta(sectionId, { tone: t.id })
                          }
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            tone === t.id
                              ? "bg-[var(--storefront-accent)] text-white"
                              : "hover:opacity-75"
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>

                    {/* Section Vertical Spacing Picker */}
                    {!managesOwnPadding && (
                      <div className="inline-flex items-center rounded-full bg-[var(--storefront-background)] p-1">
                        {SPACING_OPTIONS.map((sp) => (
                          <button
                            key={sp.id}
                            type="button"
                            onClick={() =>
                              updateSectionMeta(sectionId, { spacing: sp.id })
                            }
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              spacing === sp.id
                                ? "bg-[var(--storefront-accent)] text-white"
                                : "hover:opacity-75"
                            }`}
                          >
                            {sp.label}
                          </button>
                        ))}
                      </div>
                    )}
                      </div>
                    </details>

                    {/* Per-Section Move Up/Down/Remove Controls */}
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleCanvasSectionAction("move-up", sectionId)}
                        aria-label={`Geser atas ${SECTION_TITLE_MAP[sectionId]}`}
                        title="Geser ke atas"
                        className="flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-black/10 bg-[var(--storefront-background)] disabled:opacity-30 hover:text-[var(--storefront-accent)]"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === activeSections.length - 1}
                        onClick={() => handleCanvasSectionAction("move-down", sectionId)}
                        aria-label={`Geser bawah ${SECTION_TITLE_MAP[sectionId]}`}
                        title="Geser ke bawah"
                        className="flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-black/10 bg-[var(--storefront-background)] disabled:opacity-30 hover:text-[var(--storefront-accent)]"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={activeSections.length <= 1}
                        onClick={() => handleCanvasSectionAction("remove", sectionId)}
                        aria-label={`Hapus ${SECTION_TITLE_MAP[sectionId]}`}
                        title="Hapus section"
                        className="flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-rose-500/20 bg-[var(--storefront-background)] text-rose-600 disabled:opacity-30 hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                  </div>
                </div>
              </div>

              <div
                style={toneStyle}
                className={`${toneClass} ${spacingClass} transition-colors`}
              >
                {content}
              </div>
            </div>
          );
        })}

        {isCanvasMode && availableCanvasToAdd.length > 0 && (
          <section
            aria-label="Tambah section di Mode Kanvas"
            className="bg-[var(--storefront-surface)] px-4 py-5 sm:px-8 sm:py-8"
          >
            <details className="group mx-auto max-w-[1600px]">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-center gap-2 border border-[var(--storefront-line)] bg-[var(--storefront-background)] px-5 text-sm font-semibold text-[var(--storefront-ink)] transition-colors hover:border-[var(--storefront-accent)] [&::-webkit-details-marker]:hidden">
                <Plus className="h-5 w-5 text-[var(--storefront-accent)]" aria-hidden="true" />
                <span>Tambah section</span>
                <ChevronDown className="ml-1 h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                {availableCanvasToAdd.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => handleCanvasSectionAction("add", sec.id)}
                    className="inline-flex min-h-14 items-center gap-3 border border-[var(--storefront-line)] bg-[var(--storefront-background)] px-3 text-left text-sm font-semibold text-[var(--storefront-ink)] transition-colors hover:border-[var(--storefront-accent)] hover:text-[var(--storefront-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--storefront-accent)]"
                  >
                    {(() => {
                      const SectionIcon = SECTION_ICON_MAP[sec.id];
                      return (
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center bg-[var(--storefront-surface)] text-[var(--storefront-accent)]" aria-hidden="true">
                          <SectionIcon className="h-4 w-4" />
                        </span>
                      );
                    })()}
                    <span>{sec.title}</span>
                  </button>
                ))}
              </div>
            </details>
          </section>
        )}

      </main>
      <Footer />

      <RecommendationDrawer
        isOpen={isQuizOpen}
        onClose={() => setIsQuizOpen(false)}
        products={products}
      />
    </div>
    </CanvasPreviewSettings.Provider>
  );
}
