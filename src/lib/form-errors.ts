import { toast } from "sonner";
import { ApiError } from "@/lib/api";

export type FieldErrors = Record<string, string>;

/**
 * Turns a failed request into errors keyed by the form's own field names.
 * `aliases` maps backend property names onto the names this form renders,
 * e.g. `{ priceCents: "priceDollars" }`. Details without a field land on
 * `form`, so a page can still show them above the submit button.
 */
export function apiFieldErrors(
  error: unknown,
  aliases: Record<string, string> = {},
): FieldErrors {
  if (!(error instanceof ApiError) || !error.details?.length) {
    return {};
  }
  const errors: FieldErrors = {};
  for (const detail of error.details) {
    const field = detail.field
      ? (aliases[detail.field] ?? detail.field)
      : "form";
    errors[field] ??= detail.message;
  }
  return errors;
}

/**
 * Reports a failed submit the way every form does: field errors are returned
 * so the caller can paint them under the matching inputs (never as a toast),
 * and a form-wide failure without a field is surfaced as a toast.
 */
export function reportApiError(
  error: unknown,
  fallback: string,
  aliases: Record<string, string> = {},
): FieldErrors {
  const fields = apiFieldErrors(error, aliases);
  if (fields.form) {
    toast.error(fields.form);
  } else if (Object.keys(fields).length === 0) {
    toast.error(error instanceof ApiError ? error.message : fallback);
  }
  return fields;
}
