import type { BusinessSettings, WorkflowMode } from "@/types/catalove";

export const ORDER_PATHS: readonly WorkflowMode[] = [
  "whatsapp_direct",
  "preorder_calendar",
  "cart_checkout",
  "inquiry_only",
];

export function isWorkflowMode(value: unknown): value is WorkflowMode {
  return typeof value === "string" && ORDER_PATHS.includes(value as WorkflowMode);
}

export function normalizeWorkflowMode(value: unknown, fallback: WorkflowMode = "whatsapp_direct"): WorkflowMode {
  return isWorkflowMode(value) ? value : fallback;
}

export function getEnabledOrderPaths(settings: Pick<BusinessSettings, "workflow_mode" | "enabled_order_paths">): WorkflowMode[] {
  const valid = Array.isArray(settings.enabled_order_paths)
    ? [...new Set(settings.enabled_order_paths.filter(isWorkflowMode))]
    : [];
  if (valid.length) return valid;
  return [isWorkflowMode(settings.workflow_mode) ? settings.workflow_mode : "whatsapp_direct"];
}

export function getProductOrderPath(
  settings: Pick<BusinessSettings, "workflow_mode" | "enabled_order_paths" | "product_order_paths">,
  productId: string
): WorkflowMode {
  const enabled = getEnabledOrderPaths(settings);
  const selected = settings.product_order_paths?.[productId];
  if (isWorkflowMode(selected) && enabled.includes(selected)) return selected;
  return isWorkflowMode(settings.workflow_mode) && enabled.includes(settings.workflow_mode)
    ? settings.workflow_mode
    : enabled[0];
}

export function toggleEnabledOrderPath(
  settings: BusinessSettings,
  path: WorkflowMode
): BusinessSettings {
  const enabled = getEnabledOrderPaths(settings);
  if (enabled.includes(path)) {
    if (enabled.length === 1) return settings;
    const next = enabled.filter((item) => item !== path);
    return {
      ...settings,
      enabled_order_paths: next,
      workflow_mode: settings.workflow_mode === path ? next[0] : settings.workflow_mode,
    };
  }
  return { ...settings, enabled_order_paths: [...enabled, path] };
}

export function assignProductOrderPath(
  settings: BusinessSettings,
  productId: string,
  path: WorkflowMode
): BusinessSettings {
  const enabled = getEnabledOrderPaths(settings);
  return {
    ...settings,
    enabled_order_paths: enabled.includes(path) ? enabled : [...enabled, path],
    product_order_paths: { ...(settings.product_order_paths || {}), [productId]: path },
  };
}

export function sanitizeProductOrderPaths(value: unknown): Record<string, WorkflowMode> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .filter(([id, path]) => id.length > 0 && id.length <= 128 && isWorkflowMode(path))
      .slice(0, 1000)
  ) as Record<string, WorkflowMode>;
}
