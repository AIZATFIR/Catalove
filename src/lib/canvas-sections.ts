import type { CanvasSectionId, ThemeConfig } from "@/types/catalove";
import {
  hydrateThemeFromCatalogDocument,
  themeWithCatalogDocumentFromLegacy,
} from "@/lib/catalog-document";

export type CanvasSectionEdit = "add" | "remove" | "move-up" | "move-down";

/** Small, complete starter catalog: brand intro, products, and the buying process. */
export const DEFAULT_CANVAS_DRAFT_ORDER: readonly CanvasSectionId[] = [
  "hero",
  "feed",
  "process_steps",
];

export function normalizeCanvasSections(
  order: readonly CanvasSectionId[] | undefined,
  validIds: ReadonlySet<CanvasSectionId>,
  fallback: readonly CanvasSectionId[],
  hidden: readonly CanvasSectionId[] = []
): CanvasSectionId[] {
  return recoverCanvasSectionOrder(order, validIds, fallback, hidden).sections;
}

export interface CanvasSectionRecoveryResult {
  sections: CanvasSectionId[];
  recovered: boolean;
  droppedIds: string[];
}

export function recoverCanvasSectionOrder(
  order: readonly CanvasSectionId[] | undefined,
  validIds: ReadonlySet<CanvasSectionId>,
  fallback: readonly CanvasSectionId[],
  hidden: readonly CanvasSectionId[] = []
): CanvasSectionRecoveryResult {
  const hiddenIds = new Set(hidden);
  const seen = new Set<CanvasSectionId>();
  const validUnique: CanvasSectionId[] = [];
  const droppedIds: string[] = [];

  for (const rawId of order || []) {
    if (!validIds.has(rawId) || seen.has(rawId)) {
      droppedIds.push(String(rawId));
      continue;
    }
    seen.add(rawId);
    if (!hiddenIds.has(rawId)) {
      validUnique.push(rawId);
    }
  }

  if (validUnique.length > 0) {
    return {
      sections: validUnique,
      recovered: droppedIds.length > 0,
      droppedIds,
    };
  }

  return {
    sections: [...fallback],
    recovered: Array.isArray(order),
    droppedIds,
  };
}

export function reorderCanvasSection(
  order: readonly CanvasSectionId[],
  fromId: CanvasSectionId,
  toId: CanvasSectionId
): CanvasSectionId[] {
  const fromIdx = order.indexOf(fromId);
  const toIdx = order.indexOf(toId);
  if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return [...order];
  const next = [...order];
  const [moved] = next.splice(fromIdx, 1);
  next.splice(toIdx, 0, moved);
  return next;
}

export function getAvailableCanvasSections<T extends { id: CanvasSectionId }>(
  order: readonly CanvasSectionId[],
  allowedSections: readonly T[]
): T[] {
  const active = new Set(order);
  return allowedSections.filter((section) => !active.has(section.id));
}

export interface CanvasHistoryState<T> {
  past: T[];
  present: T;
  future: T[];
}

const MAX_CANVAS_HISTORY = 30;

export function createCanvasHistory<T>(initial: T): CanvasHistoryState<T> {
  return {
    past: [],
    present: initial,
    future: [],
  };
}

export function pushCanvasHistory<T>(
  state: CanvasHistoryState<T>,
  nextPresent: T
): CanvasHistoryState<T> {
  if (JSON.stringify(state.present) === JSON.stringify(nextPresent)) {
    return state;
  }
  const past = [...state.past, state.present].slice(-MAX_CANVAS_HISTORY);
  return {
    past,
    present: nextPresent,
    future: [],
  };
}

export function undoCanvasHistory<T>(
  state: CanvasHistoryState<T>
): CanvasHistoryState<T> {
  if (state.past.length === 0) return state;
  const previous = state.past[state.past.length - 1];
  return {
    past: state.past.slice(0, -1),
    present: previous,
    future: [state.present, ...state.future].slice(0, MAX_CANVAS_HISTORY),
  };
}

export function redoCanvasHistory<T>(
  state: CanvasHistoryState<T>
): CanvasHistoryState<T> {
  if (state.future.length === 0) return state;
  const [next, ...rest] = state.future;
  return {
    past: [...state.past, state.present].slice(-MAX_CANVAS_HISTORY),
    present: next,
    future: rest,
  };
}

export function addCanvasSection(
  order: readonly CanvasSectionId[],
  id: CanvasSectionId
): CanvasSectionId[] {
  return order.includes(id) ? [...order] : [...order, id];
}

export function addCanvasSectionToTheme(
  theme: ThemeConfig,
  id: CanvasSectionId,
  validIds: ReadonlySet<CanvasSectionId>,
  fallback: readonly CanvasSectionId[]
): ThemeConfig {
  const order = normalizeCanvasSections(
    theme.canvas_draft_order,
    validIds,
    fallback,
    theme.hidden_sections
  );
  return {
    ...theme,
    canvas_draft_order: addCanvasSection(order, id),
    hidden_sections: (theme.hidden_sections || []).filter(
      (sectionId) => sectionId !== id
    ),
  };
}

export function removeCanvasSection(
  order: readonly CanvasSectionId[],
  id: CanvasSectionId
): CanvasSectionId[] {
  if (order.length <= 1 || !order.includes(id)) return [...order];
  return order.filter((item) => item !== id);
}

export function moveCanvasSection(
  order: readonly CanvasSectionId[],
  id: CanvasSectionId,
  direction: -1 | 1
): CanvasSectionId[] {
  const index = order.indexOf(id);
  const nextIndex = index + direction;
  if (index < 0 || nextIndex < 0 || nextIndex >= order.length) return [...order];

  const next = [...order];
  [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
  return next;
}

export function updateCanvasSectionOrder(
  theme: ThemeConfig,
  action: CanvasSectionEdit,
  id: CanvasSectionId,
  validIds: ReadonlySet<CanvasSectionId>,
  fallback: readonly CanvasSectionId[]
): ThemeConfig {
  // A versioned document is the source for editor operations. Legacy arrays
  // are hydrated only as a compatibility mirror for the existing renderer.
  const sourceTheme = hydrateThemeFromCatalogDocument(theme, fallback);
  const allSections = normalizeCanvasSections(
    sourceTheme.canvas_draft_order,
    validIds,
    fallback,
    []
  );
  const hidden = new Set((sourceTheme.hidden_sections || []).filter((sectionId) => validIds.has(sectionId)));

  if (action === "add") {
    return themeWithCatalogDocumentFromLegacy({
      ...sourceTheme,
      canvas_draft_order: addCanvasSection(allSections, id),
      hidden_sections: [...hidden].filter((sectionId) => sectionId !== id),
    }, fallback);
  }

  const visible = allSections.filter((sectionId) => !hidden.has(sectionId));

  if (action === "remove") {
    if (visible.length <= 1 || !allSections.includes(id)) return sourceTheme;
    return themeWithCatalogDocumentFromLegacy({
      ...sourceTheme,
      canvas_draft_order: allSections.filter((sectionId) => sectionId !== id),
      hidden_sections: [...hidden].filter((sectionId) => sectionId !== id),
    }, fallback);
  }

  const reorderedVisible = moveCanvasSection(
    visible,
    id,
    action === "move-up" ? -1 : 1
  );
  let visibleIndex = 0;
  return themeWithCatalogDocumentFromLegacy({
    ...sourceTheme,
    canvas_draft_order: allSections.map((sectionId) =>
      hidden.has(sectionId) ? sectionId : reorderedVisible[visibleIndex++]
    ),
  }, fallback);
}

export function setCanvasSectionVisibility(
  theme: ThemeConfig,
  id: CanvasSectionId,
  visible: boolean,
  validIds: ReadonlySet<CanvasSectionId>,
  fallback: readonly CanvasSectionId[]
): ThemeConfig {
  const sourceTheme = hydrateThemeFromCatalogDocument(theme, fallback);
  const order = normalizeCanvasSections(sourceTheme.canvas_draft_order, validIds, fallback, []);
  if (!order.includes(id)) return sourceTheme;

  const hidden = new Set((sourceTheme.hidden_sections || []).filter((sectionId) => validIds.has(sectionId)));
  if (visible) {
    hidden.delete(id);
  } else {
    const visibleCount = order.filter((sectionId) => !hidden.has(sectionId)).length;
    if (!hidden.has(id) && visibleCount <= 1) return sourceTheme;
    hidden.add(id);
  }

  return themeWithCatalogDocumentFromLegacy({
    ...sourceTheme,
    canvas_draft_order: order,
    hidden_sections: [...hidden],
  }, fallback);
}

export function getHiddenCanvasSections(
  theme: Pick<ThemeConfig, "canvas_draft_order" | "hidden_sections">,
  validIds: ReadonlySet<CanvasSectionId>,
  fallback: readonly CanvasSectionId[]
): CanvasSectionId[] {
  const hidden = new Set(theme.hidden_sections || []);
  return normalizeCanvasSections(theme.canvas_draft_order, validIds, fallback, [])
    .filter((id) => hidden.has(id));
}

export function publishCanvasSectionOrder(
  theme: ThemeConfig,
  validIds: ReadonlySet<CanvasSectionId>,
  fallback: readonly CanvasSectionId[]
): ThemeConfig {
  const sourceTheme = hydrateThemeFromCatalogDocument(theme, fallback);
  return themeWithCatalogDocumentFromLegacy({
    ...sourceTheme,
    section_order: normalizeCanvasSections(
      sourceTheme.canvas_draft_order,
      validIds,
      fallback,
      sourceTheme.hidden_sections
    ),
    hidden_sections: [],
  }, fallback);
}

export function hasUnpublishedCanvasOrder(
  theme: Pick<ThemeConfig, "canvas_draft_order" | "section_order" | "hidden_sections">,
  validIds: ReadonlySet<CanvasSectionId>,
  fallback: readonly CanvasSectionId[]
): boolean {
  const published = normalizeCanvasSections(
    theme.section_order,
    validIds,
    fallback
  );
  const draft = normalizeCanvasSections(
    theme.canvas_draft_order,
    validIds,
    fallback,
    theme.hidden_sections
  );
  return published.length !== draft.length || published.some((id, index) => id !== draft[index]);
}
