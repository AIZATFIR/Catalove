import type { BusinessSettings, ProductRequestField } from "@/types/catalove";

const FIELD_TYPES = new Set(["text", "choice", "date", "note", "quantity"]);
const FIELD_ID = /^[a-zA-Z0-9_-]{1,48}$/;
const MAX_FIELDS_PER_PRODUCT = 8;
const MAX_CHOICE_OPTIONS = 12;

export function sanitizeProductRequestFields(value: unknown): ProductRequestField[] {
  if (!Array.isArray(value)) return [];
  const fields: ProductRequestField[] = [];
  const seen = new Set<string>();

  for (const candidate of value) {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) continue;
    const field = candidate as Record<string, unknown>;
    const id = typeof field.id === "string" ? field.id.trim() : "";
    const type = typeof field.type === "string" ? field.type : "";
    const label = typeof field.label === "string" ? field.label.trim().slice(0, 60) : "";
    if (!FIELD_ID.test(id) || seen.has(id) || !FIELD_TYPES.has(type) || !label) continue;

    const normalized: ProductRequestField = {
      id,
      type: type as ProductRequestField["type"],
      label,
      required: type === "note" ? false : field.required === true,
    };
    if (type === "choice") {
      const options = Array.isArray(field.options)
        ? [...new Set(field.options
            .filter((option): option is string => typeof option === "string")
            .map((option) => option.trim().slice(0, 80))
            .filter(Boolean))]
            .slice(0, MAX_CHOICE_OPTIONS)
        : [];
      if (options.length < 2) continue;
      normalized.options = options;
      if (field.option_surcharges && typeof field.option_surcharges === "object" && !Array.isArray(field.option_surcharges)) {
        const rawSurcharges = field.option_surcharges as Record<string, unknown>;
        const surcharges: Record<string, number> = {};
        for (const option of options) {
          const amount = rawSurcharges[option];
          if (typeof amount === "number" && Number.isSafeInteger(amount) && amount >= 0 && amount <= 100_000_000) {
            surcharges[option] = amount;
          }
        }
        if (Object.keys(surcharges).length) normalized.option_surcharges = surcharges;
      }
    }
    if (type === "quantity") {
      const minimum = Number.isSafeInteger(field.quantity_min) && Number(field.quantity_min) >= 1
        ? Math.min(100_000, Number(field.quantity_min))
        : 1;
      const maximum = Number.isSafeInteger(field.quantity_max) && Number(field.quantity_max) >= minimum
        ? Math.min(100_000, Number(field.quantity_max))
        : Math.max(minimum, 1000);
      normalized.quantity_min = minimum;
      normalized.quantity_max = maximum;
      normalized.quantity_unit = typeof field.quantity_unit === "string"
        ? field.quantity_unit.trim().slice(0, 16) || "pcs"
        : "pcs";
      if (Array.isArray(field.quantity_price_tiers)) {
        const tiers = field.quantity_price_tiers
          .filter((tier): tier is Record<string, unknown> => Boolean(tier) && typeof tier === "object" && !Array.isArray(tier))
          .map((tier) => ({ minimum_quantity: tier.minimum_quantity, price_per_unit: tier.price_per_unit }))
          .filter((tier) => Number.isSafeInteger(tier.minimum_quantity)
            && Number(tier.minimum_quantity) >= minimum
            && Number(tier.minimum_quantity) <= maximum
            && Number.isSafeInteger(tier.price_per_unit)
            && Number(tier.price_per_unit) >= 1000
            && Number(tier.price_per_unit) <= 100_000_000)
          .map((tier) => ({ minimum_quantity: Number(tier.minimum_quantity), price_per_unit: Number(tier.price_per_unit) }))
          .sort((a, b) => a.minimum_quantity - b.minimum_quantity)
          .filter((tier, index, all) => index === 0 || tier.minimum_quantity !== all[index - 1].minimum_quantity)
          .slice(0, 12);
        if (tiers.length) normalized.quantity_price_tiers = tiers;
      }
      if (Number.isSafeInteger(field.deposit_percent) && Number(field.deposit_percent) >= 1 && Number(field.deposit_percent) <= 100) {
        normalized.deposit_percent = Number(field.deposit_percent);
      }
    }

    fields.push(normalized);
    seen.add(id);
    if (fields.length >= MAX_FIELDS_PER_PRODUCT) break;
  }

  return fields;
}

export function getProductRequestFields(
  settings: Pick<BusinessSettings, "product_request_fields">,
  productId: string
): ProductRequestField[] {
  return sanitizeProductRequestFields(settings.product_request_fields?.[productId]);
}

export function sanitizeProductRequestFieldsByProduct(value: unknown): Record<string, ProductRequestField[]> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([id]) => id.length > 0 && id.length <= 128)
    .slice(0, 1000)
    .map(([id, fields]) => [id, sanitizeProductRequestFields(fields)] as const)
    .filter(([, fields]) => fields.length > 0);
  return Object.fromEntries(entries);
}

export function assignProductRequestFields(
  settings: BusinessSettings,
  productId: string,
  fields: readonly ProductRequestField[]
): BusinessSettings {
  const next = { ...(settings.product_request_fields || {}) };
  const previous = sanitizeProductRequestFields(next[productId]);
  const normalized = sanitizeProductRequestFields(fields);
  if (normalized.length) next[productId] = normalized;
  else delete next[productId];
  const versions = { ...(settings.product_quote_versions || {}) };
  const hasQuoteRules = (items: readonly ProductRequestField[]) => items.some((field) =>
    field.type === "quantity"
    || (field.type === "choice" && Object.values(field.option_surcharges || {}).some((amount) => amount > 0))
  );
  if (hasQuoteRules(previous) || hasQuoteRules(normalized)) {
    const oldVersion = Number.isSafeInteger(versions[productId]) && (versions[productId] || 0) >= 1 ? versions[productId] : 0;
    versions[productId] = Math.max(1, oldVersion + (JSON.stringify(previous) === JSON.stringify(normalized) ? 0 : 1));
  }
  return { ...settings, product_request_fields: next, product_quote_versions: versions };
}

export function getProductQuoteVersion(
  settings: Pick<BusinessSettings, "product_quote_versions">,
  productId: string,
): number | null {
  const version = settings.product_quote_versions?.[productId];
  return typeof version === "number" && Number.isSafeInteger(version) && version >= 1 ? version : null;
}

export function sanitizeProductQuoteVersions(value: unknown): Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .filter(([id, version]) => id.length > 0 && id.length <= 128
        && Number.isSafeInteger(version) && Number(version) >= 1 && Number(version) <= 1_000_000)
      .slice(0, 1000)
      .map(([id, version]) => [id, Number(version)])
  );
}

export function hasRequiredProductAnswers(
  fields: readonly ProductRequestField[],
  answers: Readonly<Record<string, string>>
): boolean {
  return fields.every((field) => {
    if (!field.required) return true;
    const answer = (answers[field.id] || "").trim();
    if (!answer) return false;
    if (field.type === "choice") return field.options?.includes(answer) === true;
    if (field.type === "date") {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(answer)) return false;
      const date = new Date(`${answer}T00:00:00.000Z`);
      return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === answer;
    }
    if (field.type === "quantity") {
      const value = Number(answer);
      return /^\d+$/.test(answer)
        && Number.isSafeInteger(value)
        && value >= (field.quantity_min || 1)
        && value <= (field.quantity_max || 1000);
    }
    return true;
  });
}

