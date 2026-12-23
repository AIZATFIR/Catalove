import type { WorkflowMode } from "@/types/catalove";

export type ProductAvailabilityMode = "ready" | "made_to_order" | "preorder" | "unavailable";

export function isProductAvailabilityMode(value: unknown): value is ProductAvailabilityMode {
  return value === "ready" || value === "made_to_order" || value === "preorder" || value === "unavailable";
}

/** Use old lead-time and buyer-path values when a record predates availability_mode. */
export function getProductAvailabilityMode(
  savedMode: unknown,
  leadTimeDays: number,
  orderPath: WorkflowMode,
): ProductAvailabilityMode {
  if (isProductAvailabilityMode(savedMode)) return savedMode;
  if (orderPath === "preorder_calendar") return "preorder";
  return leadTimeDays > 0 ? "made_to_order" : "ready";
}

export function applyProductAvailabilityMode(
  current: { leadTimeDays: number; orderPath: WorkflowMode },
  mode: ProductAvailabilityMode,
): { mode: ProductAvailabilityMode; leadTimeDays: number; orderPath: WorkflowMode } {
  if (mode === "ready") {
    return { mode, leadTimeDays: 0, orderPath: current.orderPath === "preorder_calendar" ? "whatsapp_direct" : current.orderPath };
  }
  if (mode === "made_to_order") {
    return { mode, leadTimeDays: Math.max(1, current.leadTimeDays), orderPath: current.orderPath === "preorder_calendar" ? "whatsapp_direct" : current.orderPath };
  }
  if (mode === "preorder") {
    return { mode, leadTimeDays: Math.max(1, current.leadTimeDays), orderPath: "preorder_calendar" };
  }
  return { ...current, mode };
}

export const PRODUCT_AVAILABILITY_OPTIONS: ReadonlyArray<{
  value: ProductAvailabilityMode;
  label: string;
  description: string;
}> = [
  { value: "ready", label: "Tersedia sekarang", description: "Siap ditanyakan atau dipesan" },
  { value: "made_to_order", label: "Dibuat setelah dipesan", description: "Cantumkan waktu persiapan" },
  { value: "preorder", label: "Preorder bertanggal", description: "Pembeli memilih tanggal" },
  { value: "unavailable", label: "Tidak tersedia", description: "Tampil tanpa tombol pesan" },
];
