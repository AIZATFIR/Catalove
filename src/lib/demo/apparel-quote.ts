export const APPAREL_SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"] as const;
export const APPAREL_PRICING_VERSION = "threadset-demo-v1";
export type ApparelSize = (typeof APPAREL_SIZES)[number];
export type ApparelProductId = "everyday-tee" | "studio-hoodie" | "carry-tote";
export type DecorationMethodId = "dtg" | "dtf" | "screen" | "embroidery";
export type ArtworkPlacementId = "left-chest" | "full-front" | "front-back";

export const APPAREL_PRODUCTS = [
  { id: "everyday-tee", name: "Everyday heavyweight tee", material: "Cotton jersey · 220 gsm", unitCents: 2800, sizes: APPAREL_SIZES, colors: [{ id: "forest", name: "Forest", hex: "#264b3d" }, { id: "chalk", name: "Chalk", hex: "#e8e4d8" }, { id: "ink", name: "Ink", hex: "#252a29" }, { id: "rose", name: "Rose grey", hex: "#aa9793" }] },
  { id: "studio-hoodie", name: "Studio fleece hoodie", material: "Brushed fleece · 320 gsm", unitCents: 5600, sizes: APPAREL_SIZES, colors: [{ id: "forest", name: "Forest", hex: "#264b3d" }, { id: "chalk", name: "Chalk", hex: "#e8e4d8" }, { id: "ink", name: "Ink", hex: "#252a29" }] },
  { id: "carry-tote", name: "Heavy canvas tote", material: "Recycled canvas · 340 gsm", unitCents: 1900, sizes: ["One size"] as const, colors: [{ id: "forest", name: "Forest", hex: "#264b3d" }, { id: "natural", name: "Natural", hex: "#d8cbb0" }, { id: "ink", name: "Ink", hex: "#252a29" }] },
] as const;

export const DECORATION_METHODS: Record<DecorationMethodId, { name: string; description: string; minimum: number; setupCents: number; perItemCents: number }> = {
  dtg: { name: "Direct to garment", description: "Full colour · small runs", minimum: 1, setupCents: 0, perItemCents: 850 },
  dtf: { name: "Direct to film", description: "Fine detail · flexible fabric", minimum: 10, setupCents: 2200, perItemCents: 700 },
  screen: { name: "Screen print", description: "Solid colour · larger runs", minimum: 30, setupCents: 9500, perItemCents: 360 },
  embroidery: { name: "Embroidery", description: "Stitched finish · small marks", minimum: 12, setupCents: 7600, perItemCents: 1150 },
};

export const ARTWORK_PLACEMENTS: Record<ArtworkPlacementId, { name: string; perItemCents: number }> = {
  "left-chest": { name: "Left chest", perItemCents: 0 },
  "full-front": { name: "Full front", perItemCents: 450 },
  "front-back": { name: "Front + back", perItemCents: 1050 },
};

export type ApparelEstimateInput = {
  productId: ApparelProductId;
  quantities: Partial<Record<ApparelSize, number>>;
  singleQuantity?: number;
  method: DecorationMethodId;
  placement: ArtworkPlacementId;
  rush: boolean;
};

export type ApparelEstimate = {
  rulesVersion: typeof APPAREL_PRICING_VERSION;
  valid: boolean;
  quantity: number;
  minimum: number;
  unitCents: number;
  setupCents: number;
  discountPercent: number;
  discountCents: number;
  rushCents: number;
  subtotalCents: number;
  totalCents: number;
  message?: string;
};

export function calculateApparelEstimate(input: ApparelEstimateInput): ApparelEstimate {
  const product = APPAREL_PRODUCTS.find((item) => item.id === input.productId);
  const method = DECORATION_METHODS[input.method];
  const placement = ARTWORK_PLACEMENTS[input.placement];
  if (!product || !method || !placement) return invalidEstimate(0, 0, "Choose a supported product and decoration method.");

  const sizeKeys = product.id === "carry-tote" ? [] : APPAREL_SIZES;
  let quantity = 0;
  for (const size of sizeKeys) {
    const value = input.quantities[size] ?? 0;
    if (!Number.isInteger(value) || value < 0 || value > 500) {
      return invalidEstimate(quantity, method.minimum, "Each size quantity must be a whole number from 0 to 500.");
    }
    quantity += value;
  }
  if (product.id === "carry-tote") {
    const toteQuantity = input.singleQuantity ?? 0;
    if (!Number.isInteger(toteQuantity) || toteQuantity < 0 || toteQuantity > 500) {
      return invalidEstimate(0, method.minimum, "Quantity must be a whole number from 0 to 500.");
    }
    quantity = toteQuantity;
  }
  if (quantity > 500) return invalidEstimate(quantity, method.minimum, "This demo supports up to 500 items per estimate.");
  if (quantity < method.minimum) {
    return invalidEstimate(quantity, method.minimum, `${method.name} starts at ${method.minimum} items in this example.`);
  }

  const unitCents = product.unitCents + method.perItemCents + placement.perItemCents;
  const itemsCents = unitCents * quantity;
  const discountPercent = quantity >= 100 ? 15 : quantity >= 50 ? 10 : quantity >= 25 ? 5 : 0;
  const discountCents = Math.round((itemsCents * discountPercent) / 100);
  const rushCents = input.rush ? Math.round(itemsCents * 0.2) : 0;
  const subtotalCents = itemsCents + method.setupCents + rushCents;
  const totalCents = subtotalCents - discountCents;

  return {
    rulesVersion: APPAREL_PRICING_VERSION,
    valid: true,
    quantity,
    minimum: method.minimum,
    unitCents,
    setupCents: method.setupCents,
    discountPercent,
    discountCents,
    rushCents,
    subtotalCents,
    totalCents,
  };
}

function invalidEstimate(quantity: number, minimum: number, message: string): ApparelEstimate {
  return { rulesVersion: APPAREL_PRICING_VERSION, valid: false, quantity, minimum, unitCents: 0, setupCents: 0, discountPercent: 0, discountCents: 0, rushCents: 0, subtotalCents: 0, totalCents: 0, message };
}

export function formatAud(cents: number) {
  return new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(cents / 100);
}
