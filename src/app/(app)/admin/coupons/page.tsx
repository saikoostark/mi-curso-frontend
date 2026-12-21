"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type {
  CouponType,
  CouponView,
  CourseView,
  CreateCouponInput,
} from "@/lib/types";
import { Dialog } from "@/components/dialog";
import { Pager } from "@/components/pager";
import { btn, cardCls, chipCls, inputCls, Field } from "@/lib/ui";
import { reportApiError, type FieldErrors } from "@/lib/form-errors";
import { dollarsToCents, formatPrice, ownerName } from "@/lib/course";

interface CouponFormValue {
  courseId: string;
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
  courseId: "",
  code: "",
  title: "",
  type: "percent",
  value: "20",
  active: true,
  startsAt: "",
  expiresAt: "",
  maxRedemptions: "",
};

function toIso(value: string): string | null {
  return value ? new Date(value).toISOString() : null;
}

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<CouponView[] | null>(null);
  const [courses, setCourses] = useState<CourseView[]>([]);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [active, setActive] = useState<"all" | "true" | "false">("all");
  const [courseId, setCourseId] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [form, setForm] = useState<CouponFormValue>(EMPTY_FORM);
  const [editing, setEditing] = useState<CouponView | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [deleteTarget, setDeleteTarget] = useState<CouponView | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    api.admin
      .listCourses({ page: 1, limit: 100, sort: "title", order: "asc" })
      .then((data) => {
        if (!cancelled) setCourses(data.page);
      })
      .catch(() => {
        /* The coupon list still works without course titles. */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const reload = async () => {
    try {
      const data = await api.listAdminCoupons({
        page,
        limit: 20,
        search: debounced || undefined,
        active: active === "all" ? undefined : active === "true",
        courseId: courseId || undefined,
      });
      setCoupons(data.page);
      setTotalPages(data.pagination.totalPages);
      setTotal(data.pagination.total);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not load coupons.",
      );
      setCoupons([]);
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.listAdminCoupons({
          page,
          limit: 20,
          search: debounced || undefined,
          active: active === "all" ? undefined : active === "true",
          courseId: courseId || undefined,
        });
        if (!cancelled) {
          setCoupons(data.page);
          setTotalPages(data.pagination.totalPages);
          setTotal(data.pagination.total);
        }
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
  }, [page, debounced, active, courseId]);

  function startCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, courseId });
    setErrors({});
    setOpen(true);
  }

  function startEdit(coupon: CouponView) {
    setErrors({});
    setEditing(coupon);
    setForm({
      courseId: coupon.courseId,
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
    const nextErrors: FieldErrors = {};
    if (!editing && !form.courseId) {
      nextErrors.courseId = "Choose the course this coupon applies to.";
    }
    if (!form.code.trim()) {
      nextErrors.code = "Enter a coupon code.";
    }
    if (!form.title.trim()) {
      nextErrors.title = "Enter a coupon title.";
    }
    const numericValue =
      form.type === "percent"
        ? Number(form.value)
        : dollarsToCents(form.value || "0");
    if (!Number.isFinite(numericValue) || numericValue < 1) {
      nextErrors.value =
        form.type === "percent"
          ? "Enter a percent between 1 and 100."
          : "Enter an amount greater than zero.";
    } else if (form.type === "percent" && numericValue > 100) {
      nextErrors.value = "A percent discount cannot exceed 100.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});

    const input: CreateCouponInput = {
      code: form.code.trim().toUpperCase(),
      title: form.title.trim(),
      type: form.type,
      value: numericValue,
      active: form.active,
      startsAt: toIso(form.startsAt),
      expiresAt: toIso(form.expiresAt),
      maxRedemptions: form.maxRedemptions ? Number(form.maxRedemptions) : null,
    };

    setBusy(true);
    try {
      if (editing) {
        await api.updateAdminCoupon(editing.id, input);
        toast.success("Coupon updated.");
      } else {
        await api.createAdminCoupon(form.courseId, input);
        toast.success("Coupon created.");
      }
      setOpen(false);
      setEditing(null);
      setForm(EMPTY_FORM);
      await reload();
    } catch (err) {
      setErrors(reportApiError(err, "Could not save coupon."));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api.deleteAdminCoupon(deleteTarget.id);
      toast.success("Coupon deleted.");
      setDeleteTarget(null);
      await reload();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not delete coupon.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
            Coupons
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Every course coupon, with usage and validity at a glance.
          </p>
        </div>
        <button type="button" className={btn("primary")} onClick={startCreate}>
          New coupon
        </button>
      </div>

      <div className={`${cardCls} mt-6 flex flex-wrap items-end gap-3 p-4`}>
        <label className="min-w-52 flex-1 text-xs font-semibold text-[var(--muted)]">
          <span className="mb-1 block">Search</span>
          <input
            className={`${inputCls} w-full px-3 py-2 text-sm`}
            placeholder="Code, title or course…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <label className="text-xs font-semibold text-[var(--muted)]">
          <span className="mb-1 block">Course</span>
          <select
            className={`${inputCls} px-3 py-2 text-sm`}
            value={courseId}
            onChange={(e) => {
              setCourseId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All courses</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-semibold text-[var(--muted)]">
          <span className="mb-1 block">Status</span>
          <select
            className={`${inputCls} px-3 py-2 text-sm`}
            value={active}
            onChange={(e) => {
              setActive(e.target.value as typeof active);
              setPage(1);
            }}
          >
            <option value="all">Any</option>
            <option value="true">Active</option>
            <option value="false">Paused</option>
          </select>
        </label>
      </div>

      <p className="mt-4 text-sm text-[var(--muted)]">
        {coupons === null ? "Loading…" : `${total} coupon${total === 1 ? "" : "s"}`}
      </p>

      {coupons === null ? (
        <div className={`${cardCls} mt-2 h-40 animate-pulse opacity-60`} />
      ) : coupons.length === 0 ? (
        <div className={`${cardCls} mt-2 px-8 py-14 text-center text-sm text-[var(--muted)]`}>
          No coupons match these filters.
        </div>
      ) : (
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-xs text-[var(--muted)] uppercase">
                <th className="py-2 pr-3 font-semibold">Code</th>
                <th className="py-2 pr-3 font-semibold">Course</th>
                <th className="py-2 pr-3 font-semibold">Discount</th>
                <th className="py-2 pr-3 font-semibold">Usage</th>
                <th className="py-2 pr-3 font-semibold">Window</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((coupon) => (
                <tr key={coupon.id} className="border-b border-[var(--line)]">
                  <td className="py-3 pr-3">
                    <span className="font-mono text-xs font-bold text-[var(--accent)]">
                      {coupon.code}
                    </span>
                    <span className="block max-w-40 truncate text-xs text-[var(--muted)]">
                      {coupon.title}
                    </span>
                  </td>
                  <td className="max-w-52 truncate py-3 pr-3">
                    {coupon.courseTitle ?? coupon.courseId}
                  </td>
                  <td className="py-3 pr-3">
                    {coupon.type === "percent"
                      ? `${coupon.value}%`
                      : formatPrice(coupon.value)}
                  </td>
                  <td className="py-3 pr-3">
                    {coupon.redemptionCount}
                    {coupon.maxRedemptions !== null
                      ? ` / ${coupon.maxRedemptions}`
                      : ""}
                  </td>
                  <td className="py-3 pr-3 text-xs text-[var(--muted)]">
                    {coupon.startsAt
                      ? new Date(coupon.startsAt).toLocaleDateString()
                      : "Any"}
                    {" → "}
                    {coupon.expiresAt
                      ? new Date(coupon.expiresAt).toLocaleDateString()
                      : "Never"}
                  </td>
                  <td className="py-3 pr-3">
                    <span
                      className={
                        coupon.active
                          ? "rounded-full bg-green-500/15 px-2 py-0.5 text-[10px] font-bold text-green-600"
                          : chipCls
                      }
                    >
                      {coupon.active ? "ACTIVE" : "PAUSED"}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    <span className="inline-flex gap-2">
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
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pager page={page} totalPages={totalPages} onChange={setPage} />

      <Dialog
        open={open}
        title={editing ? "Edit coupon" : "New coupon"}
        onClose={() => setOpen(false)}
      >
        <form onSubmit={save} noValidate className="space-y-4 text-sm">
          <Field label="Course" error={errors.courseId}>
            <select
              className={`${inputCls} w-full px-3 py-2`}
              value={form.courseId}
              onChange={(e) => {
                setForm({ ...form, courseId: e.target.value });
                setErrors((prev) => ({ ...prev, courseId: "" }));
              }}
              disabled={editing !== null}
              aria-invalid={errors.courseId ? true : undefined}
              required
            >
              <option value="">Choose a course…</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title} — {ownerName(course.owner)}
                </option>
              ))}
            </select>
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Code" error={errors.code}>
              <input
                className={`${inputCls} w-full px-3 py-2 uppercase`}
                value={form.code}
                onChange={(e) => {
                  setForm({ ...form, code: e.target.value });
                  setErrors((prev) => ({ ...prev, code: "" }));
                }}
                aria-invalid={errors.code ? true : undefined}
                required
              />
            </Field>
            <Field label="Title" error={errors.title}>
              <input
                className={`${inputCls} w-full px-3 py-2`}
                value={form.title}
                onChange={(e) => {
                  setForm({ ...form, title: e.target.value });
                  setErrors((prev) => ({ ...prev, title: "" }));
                }}
                aria-invalid={errors.title ? true : undefined}
                required
              />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Type">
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
            </Field>
            <Field
              label={form.type === "percent" ? "Percent (1–100)" : "Amount ($)"}
              error={errors.value}
            >
              <input
                type="number"
                min={form.type === "percent" ? 1 : 0.01}
                max={form.type === "percent" ? 100 : undefined}
                step={form.type === "percent" ? 1 : 0.01}
                className={`${inputCls} w-full px-3 py-2`}
                value={form.value}
                onChange={(e) => {
                  setForm({ ...form, value: e.target.value });
                  setErrors((prev) => ({ ...prev, value: "" }));
                }}
                aria-invalid={errors.value ? true : undefined}
                required
              />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Starts (optional)" error={errors.startsAt}>
              <input
                type="datetime-local"
                className={`${inputCls} w-full px-3 py-2`}
                value={form.startsAt}
                onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
              />
            </Field>
            <Field label="Expires (optional)" error={errors.expiresAt}>
              <input
                type="datetime-local"
                className={`${inputCls} w-full px-3 py-2`}
                value={form.expiresAt}
                onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
              />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Max redemptions (optional)" error={errors.maxRedemptions}>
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
            </Field>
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
              {busy ? "Saving…" : editing ? "Save changes" : "Create coupon"}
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
    </div>
  );
}
