import type { BusinessSettings, ProductRequestField } from "@/types/catalove";

const FIELD_TYPES = new Set(["text", "choice", "date", "note"]);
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
  const normalized = sanitizeProductRequestFields(fields);
  if (normalized.length) next[productId] = normalized;
  else delete next[productId];
  return { ...settings, product_request_fields: next };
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
    return true;
  });
}

