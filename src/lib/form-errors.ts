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
 * Reports a failed submit the way every form does: the toast carries the
 * backend's own wording, and the returned map is painted under the matching
 * inputs.
 */
export function reportApiError(
  error: unknown,
  fallback: string,
  aliases: Record<string, string> = {},
): FieldErrors {
  const fields = apiFieldErrors(error, aliases);
  const messages = Object.values(fields);
  if (messages.length > 0) {
    toast.error(messages.join(" · "));
  } else {
    toast.error(error instanceof ApiError ? error.message : fallback);
  }
  return fields;
}
