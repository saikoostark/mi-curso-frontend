"use client";

import { Dialog } from "@/components/dialog";
import { btn } from "@/lib/ui";

/**
 * Themed confirmation for destructive actions.
 *
 * Every delete flow renders this instead of acting on the first click: the
 * message names what disappears, the cancel button is the safe default and the
 * confirm button is styled as danger. `busy` disables both buttons while the
 * request is in flight so a double click cannot repeat the mutation.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Delete",
  busy = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} title={title} onClose={onClose}>
      {description ? (
        <div className="text-sm leading-relaxed text-[var(--muted)]">
          {description}
        </div>
      ) : null}
      <div className="mt-6 flex justify-end gap-2">
        <button
          type="button"
          className={btn("ghost")}
          disabled={busy}
          onClick={onClose}
        >
          Cancel
        </button>
        <button
          type="button"
          className={btn("danger")}
          disabled={busy}
          onClick={onConfirm}
        >
          {busy ? "Working…" : confirmLabel}
        </button>
      </div>
    </Dialog>
  );
}
