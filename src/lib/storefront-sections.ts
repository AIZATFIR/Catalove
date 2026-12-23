import type { CanvasSectionId } from "@/types/catalove";
import { normalizeCanvasSections } from "@/lib/canvas-sections";
import { isCanvasSandboxPath, isTenantStorefrontPath } from "@/lib/store-routing";
import { CANVAS_SECTION_REGISTRY } from "@/lib/canvas-section-registry";

export const DEFAULT_TENANT_SECTION_ORDER: CanvasSectionId[] = [
  "hero",
  "feed",
  "collection_index",
];

/** Catalove's platform story comes before one compact, usable catalog example. */
export const DEFAULT_CATALOVE_HOME_SECTION_ORDER: readonly CanvasSectionId[] = [
  "hero",
  "process_steps",
  "feature_comparison",
  "feed",
  "pricing",
  "faq_minimal",
  "cta",
];

export function getAllowedStorefrontSections<T extends { id: CanvasSectionId }>(
  pathname: string,
  sections: readonly T[]
): T[] {
  return isTenantStorefrontPath(pathname) || isCanvasSandboxPath(pathname)
    ? sections.filter((section) => CANVAS_SECTION_REGISTRY[section.id].tenantAllowed)
    : [...sections];
}

export function getStorefrontSectionOrder(
  pathname: string,
  saved: readonly CanvasSectionId[] | undefined,
  validIds: ReadonlySet<CanvasSectionId>,
  fallback: readonly CanvasSectionId[],
  hidden: readonly CanvasSectionId[] = []
): CanvasSectionId[] {
  const isolatedStore = isTenantStorefrontPath(pathname) || isCanvasSandboxPath(pathname);
  const allowedIds = isolatedStore
    ? new Set([...validIds].filter((id) => CANVAS_SECTION_REGISTRY[id].tenantAllowed))
    : validIds;
  const safeFallback = (isolatedStore ? DEFAULT_TENANT_SECTION_ORDER : fallback).filter(
    (id) => allowedIds.has(id)
  );
  return normalizeCanvasSections(saved, allowedIds, safeFallback, hidden);
}
