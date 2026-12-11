"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { CouponType, CouponView, CreateCouponInput } from "@/lib/types";
import { Dialog } from "@/components/dialog";
import { btn, cardCls, chipCls, inputCls } from "@/lib/ui";
import { dollarsToCents, formatPrice } from "@/lib/course";

interface CouponFormValue {
  code: string;
  title: string;
  type: CouponType;
  value: string;
  active: boolean;
  startsAt: string;
  expiresAt: string;
  maxRedemptions: string;
}

const EMPTY_FORM: CouponFormValue = {
  code: "",
  title: "",
  type: "percent",
  value: "20",
  active: true,
  startsAt: "",
  expiresAt: "",
  maxRedemptions: "",
};

/** `datetime-local` -> ISO, and back. */
function toIso(value: string): string | null {
  return value ? new Date(value).toISOString() : null;
}

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

/**
 * Owner-facing coupon manager for one course.
 *
 * Creates percent or fixed coupons with an optional active window and
 * redemption cap. Fixed values are entered in dollars and stored in cents.
 */
export function CourseCoupons({ courseId }: { courseId: string }) {
  const [coupons, setCoupons] = useState<CouponView[] | null>(null);
  const [form, setForm] = useState<CouponFormValue>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CouponView | null>(null);

  async function load() {
    try {
      const data = await api.listCourseCoupons(courseId);
      setCoupons(data.coupons);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not load coupons.");
      setCoupons([]);
    }
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.listCourseCoupons(courseId);
        if (!cancelled) setCoupons(data.coupons);
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : "Could not load coupons.",
          );
          setCoupons([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [courseId]);

  function startCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setOpen(true);
  }

  function startEdit(coupon: CouponView) {
    setEditingId(coupon.id);
    setForm({
      code: coupon.code,
      title: coupon.title,
      type: coupon.type,
      value:
        coupon.type === "percent"
          ? String(coupon.value)
          : (coupon.value / 100).toFixed(2),
      active: coupon.active,
      startsAt: toLocalInput(coupon.startsAt),
      expiresAt: toLocalInput(coupon.expiresAt),
      maxRedemptions: coupon.maxRedemptions
        ? String(coupon.maxRedemptions)
        : "",
    });
    setOpen(true);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!form.code.trim() || !form.title.trim()) {
      toast.error("A code and a title are required.");
      return;
    }
    const numericValue =
      form.type === "percent"
        ? Number(form.value)
        : dollarsToCents(form.value || "0");
    if (!Number.isFinite(numericValue) || numericValue < 1) {
      toast.error("Enter a valid discount value.");
      return;
    }
    if (form.type === "percent" && numericValue > 100) {
      toast.error("A percent discount cannot exceed 100.");
      return;
    }

    const input: CreateCouponInput = {
      code: form.code.trim().toUpperCase(),
      title: form.title.trim(),
      type: form.type,
      value: numericValue,
      active: form.active,
      startsAt: toIso(form.startsAt),
      expiresAt: toIso(form.expiresAt),
      maxRedemptions: form.maxRedemptions
        ? Number(form.maxRedemptions)
        : null,
    };

    setBusy(true);
    try {
      if (editingId) {
        await api.updateCourseCoupon(courseId, editingId, input);
        toast.success("Coupon updated.");
      } else {
        await api.createCourseCoupon(courseId, input);
        toast.success("Coupon created.");
      }
      setOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not save coupon.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api.deleteCourseCoupon(courseId, deleteTarget.id);
      toast.success("Coupon deleted.");
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not delete coupon.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={`${cardCls} mt-8 p-8`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold">
            Coupons
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Codes buyers can redeem at checkout. Each learner may use a code once.
          </p>
        </div>
        <button type="button" className={btn("primary")} onClick={startCreate}>
          New coupon
        </button>
      </div>

      {coupons === null ? (
        <div className="mt-5 h-16 animate-pulse rounded-xl bg-[var(--accent)]/5" />
      ) : coupons.length === 0 ? (
        <p className="mt-5 rounded-xl border border-[var(--line)] px-4 py-6 text-center text-sm text-[var(--muted)]">
          No coupons yet.
        </p>
      ) : (
        <ul className="mt-5 divide-y divide-[var(--line)]">
          {coupons.map((coupon) => (
            <li
              key={coupon.id}
              className="flex flex-wrap items-center gap-3 py-3 text-sm"
            >
              <span className="rounded-md bg-[var(--accent)]/10 px-2 py-1 font-mono text-xs font-bold text-[var(--accent)]">
                {coupon.code}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{coupon.title}</span>
                <span className="text-xs text-[var(--muted)]">
                  {coupon.type === "percent"
                    ? `${coupon.value}% off`
                    : `${formatPrice(coupon.value)} off`}
                  {" · "}
                  {coupon.redemptionCount}
                  {coupon.maxRedemptions !== null
                    ? ` / ${coupon.maxRedemptions}`
                    : ""}{" "}
                  used
                  {coupon.expiresAt
                    ? ` · expires ${new Date(coupon.expiresAt).toLocaleDateString()}`
                    : ""}
                </span>
              </span>
              <span
                className={
                  coupon.active
                    ? "rounded-full bg-green-500/15 px-2 py-0.5 text-[10px] font-bold text-green-600"
                    : chipCls
                }
              >
                {coupon.active ? "ACTIVE" : "PAUSED"}
              </span>
              <button
                type="button"
                className={btn("secondary")}
                onClick={() => startEdit(coupon)}
              >
                Edit
              </button>
              <button
                type="button"
                className={btn("danger")}
                onClick={() => setDeleteTarget(coupon)}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={open}
        title={editingId ? "Edit coupon" : "New coupon"}
        onClose={() => setOpen(false)}
      >
        <form onSubmit={save} className="space-y-4 text-sm">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              <span className="mb-1 block">Code</span>
              <input
                className={`${inputCls} w-full px-3 py-2 uppercase`}
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="SPRING25"
                required
              />
            </label>
            <label className="block text-xs font-semibold text-[var(--muted)]">
              <span className="mb-1 block">Title</span>
              <input
                className={`${inputCls} w-full px-3 py-2`}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Spring sale"
                required
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              <span className="mb-1 block">Type</span>
              <select
                className={`${inputCls} w-full px-3 py-2`}
                value={form.type}
                onChange={(e) =>
                  setForm({ ...form, type: e.target.value as CouponType })
                }
              >
                <option value="percent">Percent off</option>
                <option value="fixed">Fixed amount (USD)</option>
              </select>
            </label>
            <label className="block text-xs font-semibold text-[var(--muted)]">
              <span className="mb-1 block">
                {form.type === "percent" ? "Percent (1–100)" : "Amount ($)"}
              </span>
              <input
                type="number"
                min={form.type === "percent" ? 1 : 0.01}
                max={form.type === "percent" ? 100 : undefined}
                step={form.type === "percent" ? 1 : 0.01}
                className={`${inputCls} w-full px-3 py-2`}
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
                required
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              <span className="mb-1 block">Starts (optional)</span>
              <input
                type="datetime-local"
                className={`${inputCls} w-full px-3 py-2`}
                value={form.startsAt}
                onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
              />
            </label>
            <label className="block text-xs font-semibold text-[var(--muted)]">
              <span className="mb-1 block">Expires (optional)</span>
              <input
                type="datetime-local"
                className={`${inputCls} w-full px-3 py-2`}
                value={form.expiresAt}
                onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              <span className="mb-1 block">Max redemptions (optional)</span>
              <input
                type="number"
                min={1}
                className={`${inputCls} w-full px-3 py-2`}
                value={form.maxRedemptions}
                onChange={(e) =>
                  setForm({ ...form, maxRedemptions: e.target.value })
                }
                placeholder="Unlimited"
              />
            </label>
            <label className="flex items-end gap-2 pb-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
                className="size-4 accent-[var(--accent)]"
              />
              Active
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              className={btn("secondary")}
              onClick={() => setOpen(false)}
            >
              Cancel
            </button>
            <button className={btn("primary")} disabled={busy}>
              {busy ? "Saving…" : editingId ? "Save changes" : "Create coupon"}
            </button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={deleteTarget !== null}
        title="Delete coupon?"
        onClose={() => setDeleteTarget(null)}
      >
        <p className="text-sm text-[var(--muted)]">
          <span className="font-bold text-[var(--text)]">
            {deleteTarget?.code}
          </span>{" "}
          will stop working immediately. Existing redemptions are kept.
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            className={btn("secondary")}
            onClick={() => setDeleteTarget(null)}
          >
            Cancel
          </button>
          <button
            type="button"
            className={btn("danger")}
            disabled={busy}
            onClick={() => void remove()}
          >
            {busy ? "Deleting…" : "Delete"}
          </button>
        </div>
      </Dialog>
    </section>
  );
}
