import { NextRequest, NextResponse } from "next/server";
import { INITIAL_SETTINGS } from "@/lib/data/seed-catalog";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getAdminSupabase } from "@/lib/supabase/server";
import { verifyCatalogWriteSession, verifyServerSession } from "@/lib/services/server-auth";
import type { BusinessSettings } from "@/types/catalove";
import { getRequestedStoreSlug, getStoreSlugFromRequest, resolveStoreBySlug } from "@/lib/services/store-service";
import { DEFAULT_TENANT_SECTION_ORDER } from "@/lib/storefront-sections";
import { getTenantTextSettingFallback } from "@/lib/tenant-settings-defaults";
import { sanitizeMarqueeAnnouncement } from "@/lib/custom-content";
import { getEnabledOrderPaths, normalizeWorkflowMode, sanitizeProductOrderPaths } from "@/lib/order-paths";
import { sanitizeProductQuoteVersions, sanitizeProductRequestFieldsByProduct } from "@/lib/product-request-fields";
import { sanitizeExternalAudioConfig } from "@/lib/utils/external-audio";
import { hydrateThemeFromCatalogDocument } from "@/lib/catalog-document";

const TEXT_KEYS = [
  "nav_cta_text",
  "hero_eyebrow",
  "hero_title",
  "hero_subtitle",
  "hero_primary_cta",
  "hero_secondary_cta",
  "hero_badge_1",
  "hero_badge_2",
  "hero_badge_3",
  "scroll_showcase_eyebrow",
  "scroll_showcase_desc",
  "scroll_showcase_button",
  "order_steps_eyebrow",
  "order_steps_title",
  "order_steps_desc",
  "order_step_1_title",
  "order_step_1_desc",
  "order_step_2_title",
  "order_step_2_desc",
  "order_step_3_title",
  "order_step_3_desc",
  "steps_eyebrow",
  "steps_title",
  "steps_desc",
  "step_1_title",
  "step_1_desc",
  "step_2_title",
  "step_2_desc",
  "step_3_title",
  "step_3_desc",
  "showcase_eyebrow",
  "showcase_title",
  "showcase_desc",
  "showcase_link_text",
  "story_eyebrow",
  "story_title",
  "story_p1",
  "story_p2",
  "feature_1_title",
  "feature_1_desc",
  "feature_2_title",
  "feature_2_desc",
  "feature_3_title",
  "feature_3_desc",
  "catalog_eyebrow",
  "catalog_title",
  "catalog_desc",
  "catalog_quiz_btn",
  "footer_tagline",
  "footer_desc",
  "footer_badge",
] as const;

export async function GET(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ settings: INITIAL_SETTINGS, persisted: false });
  }

  try {
    const supabase = await getAdminSupabase();
    if (!supabase) return NextResponse.json({ settings: INITIAL_SETTINGS, persisted: false });
    const session = await verifyServerSession(getRequestedStoreSlug(req));
    const store = await resolveStoreBySlug(getStoreSlugFromRequest(req), Boolean(session));
    if (!store) return NextResponse.json({ error: "Katalog tidak ditemukan." }, { status: 404 });

    const { data, error } = await supabase
      .from("business_settings")
      .select("*")
      .eq("store_id", store.id)
      .maybeSingle();

    let content: Record<string, any> = {};

    if (data?.content_config) {
      content = typeof data.content_config === "string" ? JSON.parse(data.content_config) : data.content_config;
    }

    // Resilient fallback storage check
    if (Object.keys(content).length === 0) {
      const { data: configRow } = await supabase
        .from("categories")
        .select("description")
        .eq("store_id", store.id)
        .eq("slug", "__content_config__")
        .maybeSingle();

      if (configRow?.description) {
        try {
          content = JSON.parse(configRow.description);
        } catch {
          // ignore parse error
        }
      }
    }

    const isCataloveStore = store.slug === "catalove";
    const textSettings: Record<string, string> = {};
    for (const key of TEXT_KEYS) {
      if (content[key] !== undefined) {
        textSettings[key] = content[key];
      } else if (data?.[key] !== undefined) {
        textSettings[key] = data[key];
      } else if (isCataloveStore && (INITIAL_SETTINGS as Record<string, any>)[key] !== undefined) {
        textSettings[key] = (INITIAL_SETTINGS as Record<string, any>)[key];
      } else if (!isCataloveStore) {
        textSettings[key] = getTenantTextSettingFallback(key, store.name) || "";
      }
    }

    const tenantThemeConfig = {
      ...INITIAL_SETTINGS.theme_config,
      section_order: DEFAULT_TENANT_SECTION_ORDER,
      canvas_draft_order: INITIAL_SETTINGS.theme_config.canvas_draft_order,
      hidden_sections: INITIAL_SETTINGS.theme_config.hidden_sections,
    };
    const rawThemeConfig = {
      ...(isCataloveStore ? INITIAL_SETTINGS.theme_config : tenantThemeConfig),
      ...(content.theme_config && typeof content.theme_config === "object" && !Array.isArray(content.theme_config)
        ? content.theme_config
        : {}),
    };
    const themeConfig = hydrateThemeFromCatalogDocument(
      rawThemeConfig,
      isCataloveStore
        ? INITIAL_SETTINGS.theme_config.canvas_draft_order || ["hero"]
        : DEFAULT_TENANT_SECTION_ORDER,
    );
    const marquee = sanitizeMarqueeAnnouncement(content.marquee_announcement || INITIAL_SETTINGS.marquee_announcement);

    return NextResponse.json({
      persisted: true,
      settings: {
        ...(session && data?.catalog_revision ? { catalog_revision: data.catalog_revision } : {}),
        ...INITIAL_SETTINGS,
        ...textSettings,
        footer_badge: store.plan === "free" ? "Powered by Catalove" : textSettings.footer_badge || INITIAL_SETTINGS.footer_badge,
        store_name: data?.store_name || (isCataloveStore ? INITIAL_SETTINGS.store_name : store.name),
        seller_whatsapp: data?.seller_whatsapp ?? (isCataloveStore ? INITIAL_SETTINGS.seller_whatsapp : ""),
        kitchen_address: data?.kitchen_address || INITIAL_SETTINGS.store_address,
        store_address: content.store_address || data?.kitchen_address || INITIAL_SETTINGS.store_address,
        currency_symbol: content.currency_symbol || INITIAL_SETTINGS.currency_symbol,
        default_lead_time_days: Number(data?.default_lead_time_days ?? INITIAL_SETTINGS.default_lead_time_days),
        business_timezone: data?.business_timezone || INITIAL_SETTINGS.business_timezone,
        instagram_handle: data?.instagram_handle || (isCataloveStore ? INITIAL_SETTINGS.instagram_handle : ""),
        tiktok_handle: content.tiktok_handle || (isCataloveStore ? INITIAL_SETTINGS.tiktok_handle : ""),
        store_tagline: data?.store_tagline ?? (isCataloveStore ? INITIAL_SETTINGS.store_tagline : `Katalog resmi ${store.name}.`),
        industry_preset: content.industry_preset || INITIAL_SETTINGS.industry_preset,
        workflow_mode: normalizeWorkflowMode(content.workflow_mode, INITIAL_SETTINGS.workflow_mode),
        enabled_order_paths: getEnabledOrderPaths({
          workflow_mode: normalizeWorkflowMode(content.workflow_mode, INITIAL_SETTINGS.workflow_mode),
          enabled_order_paths: content.enabled_order_paths,
        }),
        product_order_paths: sanitizeProductOrderPaths(content.product_order_paths),
        product_request_fields: sanitizeProductRequestFieldsByProduct(content.product_request_fields),
        product_quote_versions: sanitizeProductQuoteVersions(content.product_quote_versions),
        catalog_layout: content.catalog_layout || INITIAL_SETTINGS.catalog_layout,
        enable_preloader:
          content.enable_preloader !== undefined
            ? Boolean(content.enable_preloader)
            : INITIAL_SETTINGS.enable_preloader,
        story_image_url: content.story_image_url || INITIAL_SETTINGS.story_image_url,
        theme_config: themeConfig,
        marquee_announcement: marquee,
        external_audio: sanitizeExternalAudioConfig(content.external_audio),
      },
    });
  } catch {
    return NextResponse.json({ settings: INITIAL_SETTINGS, persisted: false });
  }
}

export async function POST(req: NextRequest) {
  const storeSlug = getRequestedStoreSlug(req);
  const session = await verifyCatalogWriteSession(storeSlug);
  if (!session) {
    return NextResponse.json(
      { error: "Akses ditolak. Silakan masuk sebagai pengelola toko." },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as Partial<BusinessSettings> & { expectedCatalogRevision?: unknown };
    const expectedRevision = body.expectedCatalogRevision;
    if (expectedRevision !== undefined &&
        (typeof expectedRevision !== "string" || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(expectedRevision))) {
      return NextResponse.json({ error: "Versi desain tidak valid. Muat katalog terbaru." }, { status: 409 });
    }
    let catalogRevision: string | undefined;
    const admin = isSupabaseConfigured() ? await getAdminSupabase() : null;
    let isFreePlan = false;
    if (isSupabaseConfigured()) {
      if (!admin) return NextResponse.json({ error: "Koneksi database tidak tersedia" }, { status: 503 });
      const { data: store, error: storeError } = await admin.from("stores").select("plan").eq("id", session.storeId).maybeSingle();
      if (storeError || !store) return NextResponse.json({ error: "Data paket toko tidak tersedia." }, { status: 503 });
      isFreePlan = store.plan === "free";
    }

    const contentConfig: Record<string, any> = {
      catalove_v3: true,
    };
    for (const key of TEXT_KEYS) {
      if ((body as any)[key] !== undefined) {
        contentConfig[key] = String((body as any)[key] || "").trim();
      }
    }
    if (isFreePlan) contentConfig.footer_badge = "Powered by Catalove";

    if (body.theme_config && typeof body.theme_config === "object" && !Array.isArray(body.theme_config)) {
      contentConfig.theme_config = hydrateThemeFromCatalogDocument(
        { ...INITIAL_SETTINGS.theme_config, ...body.theme_config },
        storeSlug === "catalove"
          ? INITIAL_SETTINGS.theme_config.canvas_draft_order || ["hero"]
          : DEFAULT_TENANT_SECTION_ORDER,
      );
    }
    if (body.marquee_announcement) contentConfig.marquee_announcement = sanitizeMarqueeAnnouncement(body.marquee_announcement);
    if (body.external_audio !== undefined) {
      contentConfig.external_audio = sanitizeExternalAudioConfig(body.external_audio);
    }
    if (body.industry_preset) contentConfig.industry_preset = body.industry_preset;
    if (body.workflow_mode !== undefined) {
      contentConfig.workflow_mode = normalizeWorkflowMode(body.workflow_mode, INITIAL_SETTINGS.workflow_mode);
    }
    if (body.enabled_order_paths !== undefined) {
      contentConfig.enabled_order_paths = getEnabledOrderPaths({
        workflow_mode: normalizeWorkflowMode(body.workflow_mode, INITIAL_SETTINGS.workflow_mode),
        enabled_order_paths: body.enabled_order_paths,
      });
    }
    if (body.product_order_paths !== undefined) {
      contentConfig.product_order_paths = sanitizeProductOrderPaths(body.product_order_paths);
    }
    if (body.product_request_fields !== undefined) {
      contentConfig.product_request_fields = sanitizeProductRequestFieldsByProduct(body.product_request_fields);
    }
    if (body.product_quote_versions !== undefined) {
      contentConfig.product_quote_versions = sanitizeProductQuoteVersions(body.product_quote_versions);
    }
    if (body.catalog_layout) contentConfig.catalog_layout = body.catalog_layout;
    if (body.enable_preloader !== undefined) contentConfig.enable_preloader = body.enable_preloader;
    if (body.story_image_url) contentConfig.story_image_url = body.story_image_url;
    if (body.store_address) contentConfig.store_address = body.store_address;
    if (body.currency_symbol) contentConfig.currency_symbol = body.currency_symbol;
    if (body.tiktok_handle) contentConfig.tiktok_handle = body.tiktok_handle;

    const cleanSettings = {
      store_name: String(body.store_name || "").trim(),
      seller_whatsapp: String(body.seller_whatsapp || "").trim(),
      kitchen_address: String(body.store_address || body.kitchen_address || "").trim(),
      default_lead_time_days: Math.max(0, Number(body.default_lead_time_days || 1)),
      business_timezone: String(body.business_timezone || "Asia/Jakarta").trim(),
      instagram_handle: String(body.instagram_handle || "").trim(),
      store_tagline: String(body.store_tagline || "").trim(),
      updated_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured()) {
      const changes = { ...cleanSettings, content_config: contentConfig };
      const settingsTable = admin!.from("business_settings");
      const { data: saved, error: upsertErr } = await (typeof expectedRevision === "string"
        ? settingsTable.update(changes).eq("store_id", session.storeId).eq("catalog_revision", expectedRevision)
        : settingsTable.upsert({ id: true, store_id: session.storeId, ...changes }, { onConflict: "store_id" }))
        .select("catalog_revision")
        .maybeSingle();

      if (!upsertErr && !saved && expectedRevision !== undefined) {
        return NextResponse.json({ error: "Katalog sudah diperbarui. Draft belum diterbitkan." }, { status: 409 });
      }
      catalogRevision = saved?.catalog_revision;
      if (upsertErr) {
        console.error("Catalove settings save failed", upsertErr.code || "database error");
        return NextResponse.json({ error: "Pengaturan belum berhasil disimpan. Coba lagi." }, { status: 500 });
      }

      // Keep the legacy fallback row in sync for existing clients.
      const { error: fallbackError } = await admin!.from("categories").upsert(
        {
          store_id: session.storeId,
          slug: "__content_config__",
          name: "System Content Config",
          description: JSON.stringify(contentConfig),
          is_active: false,
          display_order: 9999,
        },
        { onConflict: "store_id,slug" }
      );
      if (fallbackError) console.error("Catalove legacy settings mirror failed", fallbackError.code || "database error");
    }

    return NextResponse.json({
      success: true,
      settings: { ...INITIAL_SETTINGS, catalog_revision: catalogRevision, ...cleanSettings, ...contentConfig, ...(isFreePlan ? { footer_badge: "Powered by Catalove" } : {}) },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memperbarui pengaturan toko";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
