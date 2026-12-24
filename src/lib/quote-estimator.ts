import type { ProductRequestField } from "@/types/catalove";
import { hasRequiredProductAnswers } from "@/lib/product-request-fields";
import { formatPrice } from "@/lib/utils/formatters";

export interface QuoteEstimate {
  configured: boolean;
  complete: boolean;
  quantity: number;
  unitEstimate: number;
  totalEstimate: number | null;
  depositEstimate: number | null;
  selectedTierMinimum: number | null;
  optionAddOns: Array<{ label: string; amountPerUnit: number }>;
}

/**
 * Calculates a clearly provisional quote from bounded seller-entered values.
 * No user-authored expressions or formulas are evaluated.
 */
export function estimateConfiguredQuote(
  fields: readonly ProductRequestField[],
  answers: Readonly<Record<string, string>>,
  baseUnitPrice: number,
): QuoteEstimate {
  const safeBase = Number.isSafeInteger(baseUnitPrice) && baseUnitPrice >= 0
    ? baseUnitPrice
    : 0;
  const quantityField = fields.find((field) => field.type === "quantity");
  const rawQuantity = quantityField ? (answers[quantityField.id] || "").trim() : "1";
  const min = quantityField?.quantity_min || 1;
  const max = quantityField?.quantity_max || 1000;
  const parsedQuantity = !rawQuantity && !quantityField?.required
    ? min
    : /^\d+$/.test(rawQuantity) ? Number(rawQuantity) : NaN;
  const quantityIsValid = Number.isSafeInteger(parsedQuantity)
    && parsedQuantity >= min
    && parsedQuantity <= max;
  const quantity = quantityIsValid ? parsedQuantity : min;

  const optionAddOns = fields.flatMap((field) => {
    if (field.type !== "choice") return [];
    const selected = (answers[field.id] || "").trim();
    const amountPerUnit = selected ? field.option_surcharges?.[selected] : undefined;
    if (!selected || !Number.isSafeInteger(amountPerUnit) || (amountPerUnit ?? -1) < 0) return [];
    return [{ label: `${field.label}: ${selected}`, amountPerUnit: amountPerUnit as number }];
  });

  const configured = fields.some((field) =>
    field.type === "quantity"
    || (field.type === "choice" && Object.values(field.option_surcharges || {}).some((value) => value > 0))
  );
  const complete = quantityIsValid && hasRequiredProductAnswers(fields, answers);
  const selectedTier = quantityField?.quantity_price_tiers
    ?.filter((tier) => tier.minimum_quantity <= quantity)
    .at(-1);
  const unitEstimate = (selectedTier?.price_per_unit ?? safeBase)
    + optionAddOns.reduce((total, item) => total + item.amountPerUnit, 0);
  const total = unitEstimate * quantity;
  const depositEstimate = quantityField?.deposit_percent
    ? Math.ceil((total * quantityField.deposit_percent) / 100)
    : null;

  return {
    configured,
    complete,
    quantity,
    unitEstimate: Number.isSafeInteger(unitEstimate) ? unitEstimate : 0,
    totalEstimate: configured && complete && Number.isSafeInteger(total) ? total : null,
    depositEstimate: configured && complete && Number.isSafeInteger(depositEstimate) ? depositEstimate : null,
    selectedTierMinimum: selectedTier?.minimum_quantity ?? null,
    optionAddOns,
  };
}

export function buildQuoteEstimateHandoffAnswers(
  estimate: QuoteEstimate,
  currencySymbol: string = "Rp",
): Array<{ label: string; value: string }> {
  if (!estimate.configured || !estimate.complete || estimate.totalEstimate === null) return [];

  return [
    {
      label: "Rincian estimasi",
      value: `${estimate.quantity} × ${formatPrice(estimate.unitEstimate, currencySymbol)} = ${formatPrice(estimate.totalEstimate, currencySymbol)}`,
    },
    ...estimate.optionAddOns.map((addOn) => ({
      label: "Tambahan per item",
      value: `${addOn.label} (+${formatPrice(addOn.amountPerUnit, currencySymbol)}/item)`,
    })),
    ...(estimate.selectedTierMinimum === null
      ? []
      : [{
          label: "Tier harga",
          value: `Harga jumlah besar mulai ${estimate.selectedTierMinimum} item`,
        }]),
  ];
}
