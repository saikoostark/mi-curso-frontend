"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type {
  StudioAnalyticsView,
  StudioCouponStat,
  StudioRevenuePoint,
  StudioStudentView,
} from "@/lib/types";
import { Pager } from "@/components/pager";
import { btn, cardCls, chipCls, inputCls } from "@/lib/ui";
import { formatUsdCents } from "@/lib/wallet";

const RANGES = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
  { days: 365, label: "12 months" },
];

/** Dollar label for chart axes: `$1.2k`, `$950`, `$12`. */
function shortMoney(cents: number): string {
  const dollars = cents / 100;
  if (dollars >= 1_000_000) return `$${(dollars / 1_000_000).toFixed(1)}m`;
  if (dollars >= 1_000) return `$${(dollars / 1_000).toFixed(1)}k`;
  return `$${Math.round(dollars)}`;
}

/** `2026-12-01` -> `Dec 1`. */
function shortDate(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function studentName(student: StudioStudentView): string {
  const name = [student.firstName, student.lastName].filter(Boolean).join(" ");
  return name || student.username;
}

function initials(student: StudioStudentView): string {
  const source = [student.firstName, student.lastName].filter(Boolean);
  if (source.length > 0) {
    return source.map((part) => part!.charAt(0).toUpperCase()).join("");
  }
  return student.username.slice(0, 2).toUpperCase();
}

export default function CourseAnalyticsPage() {
  const params = useParams<{ id: string }>();
  const [days, setDays] = useState(30);
  const [data, setData] = useState<StudioAnalyticsView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  const [students, setStudents] = useState<StudioStudentView[] | null>(null);
  const [studentPage, setStudentPage] = useState(1);
  const [studentPages, setStudentPages] = useState(1);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(search.trim());
      setStudentPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await api.studioAnalytics(params.id, {
          days,
          interval: days > 90 ? "week" : "day",
        });
        if (!cancelled) {
          setData(result);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setData(null);
          setError(
            err instanceof ApiError
              ? err.message
              : "Could not load course analytics.",
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.id, days, nonce]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await api.studioStudents(params.id, {
          page: studentPage,
          limit: 10,
          search: debounced || undefined,
          status: status || undefined,
        });
        if (!cancelled) {
          setStudents(result.page);
          setStudentPages(result.pagination.totalPages);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError
              ? err.message
              : "Could not load the purchaser list.",
          );
          setStudents([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.id, studentPage, debounced, status, nonce]);

  if (error) {
    return (
      <div className={`${cardCls} mx-auto max-w-2xl px-8 py-12 text-center`}>
        <p className="font-[family-name:var(--font-display)] text-lg font-bold">
          Analytics unavailable
        </p>
        <p className="mt-2 text-sm text-[var(--muted)]">{error}</p>
        <Link
          href={`/studio/courses/${params.id}`}
          className={btn("secondary", "mt-5")}
        >
          ← Back to the course
        </Link>
      </div>
    );
  }

  if (!data) {
    return <div className={`${cardCls} h-96 animate-pulse opacity-60`} />;
  }

  const summary = data.summary;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href={`/studio/courses/${params.id}`}
            className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase hover:text-[var(--accent)]"
          >
            ← {data.course.title}
          </Link>
          <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
            Course analytics
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {summary.sales} sale{summary.sales === 1 ? "" : "s"} and{" "}
            {summary.activeStudents} active student
            {summary.activeStudents === 1 ? "" : "s"} in the selected period.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {RANGES.map((range) => (
            <button
              key={range.days}
              type="button"
              onClick={() => setDays(range.days)}
              className={
                days === range.days
                  ? btn("primary", "px-4 py-1.5 text-xs")
                  : btn("secondary", "px-4 py-1.5 text-xs")
              }
            >
              {range.label}
            </button>
          ))}
          <button
            type="button"
            className={btn("ghost", "px-3 py-1.5 text-xs")}
            onClick={() => setNonce((current) => current + 1)}
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Net earnings"
          value={formatUsdCents(summary.netCents)}
          hint={`${formatUsdCents(summary.grossCents)} gross · ${formatUsdCents(summary.refundedCents)} refunded`}
          accent
        />
        <Stat
          label="Sales"
          value={String(summary.netSales)}
          hint={`${summary.sales} completed · ${summary.refunds} refunded`}
        />
        <Stat
          label="Average order"
          value={formatUsdCents(summary.averageOrderCents)}
          hint={`${formatUsdCents(summary.couponDiscountCents)} given to coupons`}
        />
        <Stat
          label="Course price"
          value={formatUsdCents(String(data.course.priceCents))}
          hint={`${data.course.enrollmentCount} lifetime enrollments`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard
          className="lg:col-span-2"
          title="Money over time"
          legend={[
            { label: "Revenue", color: "var(--accent)" },
            { label: "Refunds", color: "#ef4444" },
          ]}
        >
          <MoneyChart points={data.series} />
        </ChartCard>
        <ChartCard
          title="Sales per period"
          legend={[{ label: "Sales", color: "var(--accent-2)" }]}
        >
          <SalesChart points={data.series} />
        </ChartCard>
      </div>

      {/* Coupon analytics */}
      <section className={`${cardCls} p-6`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
            Coupon performance
          </h2>
          <p className="text-xs text-[var(--muted)]">
            Redemptions in the selected period; refunded uses are released.
          </p>
        </div>
        {data.coupons.length === 0 ? (
          <p className="mt-6 text-sm text-[var(--muted)]">
            No coupons on this course yet. Create one from the course page to
            track its impact here.
          </p>
        ) : (
          <div className="scrollbar-slim mt-4 overflow-x-auto">
            <table className="w-full min-w-160 text-left text-sm">
              <thead className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
                <tr className="border-b border-[var(--line)]">
                  <th className="py-2 pr-3">Coupon</th>
                  <th className="py-2 pr-3">Discount</th>
                  <th className="py-2 pr-3 text-right">Uses</th>
                  <th className="py-2 pr-3 text-right">Given</th>
                  <th className="py-2 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {data.coupons.map((coupon) => (
                  <CouponRow key={coupon.id} coupon={coupon} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Purchasers */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
              Purchasers
            </h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Everyone who bought this course, newest first, with their coupon
              and refund history.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              className={`${inputCls} max-w-56 py-2`}
              placeholder="Search name, username, email…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <select
              className={`${inputCls} w-auto py-2`}
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setStudentPage(1);
              }}
            >
              <option value="">All purchases</option>
              <option value="completed">Completed</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>
        </div>

        {students === null ? (
          <div className={`${cardCls} mt-4 h-48 animate-pulse opacity-60`} />
        ) : students.length === 0 ? (
          <div
            className={`${cardCls} mt-4 px-6 py-10 text-center text-sm text-[var(--muted)]`}
          >
            No purchasers match these filters.
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-[var(--line)] overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--card)]">
            {students.map((student) => (
              <li
                key={student.purchaseId}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {student.avatarUrl ? (
                    // SeaweedFS URLs are plain http(s); next/image cannot optimize them.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={student.avatarUrl}
                      alt=""
                      className="size-10 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--bg-band)] text-xs font-extrabold text-[var(--accent)]">
                      {initials(student)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">
                      {studentName(student)}
                      <span className="ml-2 text-xs font-normal text-[var(--muted)]">
                        @{student.username}
                      </span>
                    </p>
                    <p className="truncate text-xs text-[var(--muted)]">
                      {student.email} ·{" "}
                      {new Date(student.purchasedAt).toLocaleDateString()}
                      {student.couponCode ? ` · ${student.couponCode}` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {student.discountCents !== "0" ? (
                    <span className="text-xs text-[var(--muted)]">
                      −{formatUsdCents(student.discountCents)}
                    </span>
                  ) : null}
                  <span className="font-[family-name:var(--font-display)] font-bold">
                    {formatUsdCents(student.amountCents)}
                  </span>
                  <span
                    className={`${chipCls} ${
                      student.status === "refunded"
                        ? "border-red-500/40 text-red-500"
                        : ""
                    }`}
                  >
                    {student.status}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}

        <Pager
          page={studentPage}
          totalPages={studentPages}
          onChange={setStudentPage}
        />
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string;
  hint?: string;
  accent?: boolean;
}) {
  return (
    <div className={`${cardCls} p-5`}>
      <p className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
        {label}
      </p>
      <p
        className={`mt-2 font-[family-name:var(--font-display)] text-2xl font-extrabold ${
          accent ? "text-[var(--accent)]" : ""
        }`}
      >
        {value}
      </p>
      {hint ? (
        <p className="mt-1 text-xs text-[var(--muted)]">{hint}</p>
      ) : null}
    </div>
  );
}

function ChartCard({
  title,
  legend,
  className,
  children,
}: {
  title: string;
  legend: Array<{ label: string; color: string }>;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`${cardCls} p-5 ${className ?? ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-[family-name:var(--font-display)] font-bold">
          {title}
        </h2>
        <div className="flex items-center gap-3">
          {legend.map((entry) => (
            <span
              key={entry.label}
              className="flex items-center gap-1.5 text-xs text-[var(--muted)]"
            >
              <span
                className="size-2 rounded-full"
                style={{ background: entry.color }}
              />
              {entry.label}
            </span>
          ))}
        </div>
      </div>
      <div className="mt-3">{children}</div>
    </div>
  );
}

const CHART_WIDTH = 720;
const CHART_HEIGHT = 220;
const PAD = { top: 14, right: 10, bottom: 28, left: 48 };

function gridLines(max: number): number[] {
  return [0, 0.5, 1].map((ratio) => Math.round(max * ratio));
}

/** X position of one series point across the plot; a lone point sits centred. */
function pointX(index: number, count: number, plotWidth: number): number {
  if (count <= 1) {
    return PAD.left + plotWidth / 2;
  }
  return PAD.left + (index / (count - 1)) * plotWidth;
}

/** SVG polyline `points` attribute for one series. */
function linePoints(
  values: number[],
  max: number,
  plotWidth: number,
  plotHeight: number,
): string {
  return values
    .map((value, index) => {
      const x = pointX(index, values.length, plotWidth);
      const y = PAD.top + plotHeight - (value / max) * plotHeight;
      return `${x},${y}`;
    })
    .join(" ");
}

/** Coloured dots joined by a line — revenue and refunds sharing one y-axis. */
function MoneyChart({ points }: { points: StudioRevenuePoint[] }) {
  const revenue = points.map((point) => Number(point.revenueCents));
  const refunds = points.map((point) => Number(point.refundCents));
  const max = Math.max(1, ...revenue, ...refunds);
  const plotWidth = CHART_WIDTH - PAD.left - PAD.right;
  const plotHeight = CHART_HEIGHT - PAD.top - PAD.bottom;
  const series = [
    { key: "revenue", values: revenue, color: "var(--accent)" },
    { key: "refunds", values: refunds, color: "#ef4444" },
  ];

  return (
    <svg
      viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
      role="img"
      aria-label="Revenue and refunds chart"
      className="h-56 w-full overflow-visible"
    >
      {gridLines(max).map((value) => {
        const y = PAD.top + plotHeight - (value / max) * plotHeight;
        return (
          <g key={value}>
            <line
              x1={PAD.left}
              x2={CHART_WIDTH - PAD.right}
              y1={y}
              y2={y}
              stroke="var(--line)"
              strokeWidth="1"
            />
            <text
              x={PAD.left - 8}
              y={y + 4}
              textAnchor="end"
              fontSize="10"
              fill="var(--muted)"
            >
              {shortMoney(value)}
            </text>
          </g>
        );
      })}
      {series.map((line) => (
        <g key={line.key}>
          <polyline
            points={linePoints(line.values, max, plotWidth, plotHeight)}
            fill="none"
            stroke={line.color}
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {line.values.map((value, index) => {
            const x = pointX(index, line.values.length, plotWidth);
            const y = PAD.top + plotHeight - (value / max) * plotHeight;
            const point = points[index];
            return (
              <g key={point.date}>
                <title>
                  {`${shortDate(point.date)} · ${formatUsdCents(point.revenueCents)} revenue · ${formatUsdCents(point.refundCents)} refunds · ${point.sales} sales`}
                </title>
                <circle cx={x} cy={y} r="6" fill="transparent" />
                <circle
                  cx={x}
                  cy={y}
                  r="3.5"
                  fill={line.color}
                  stroke="var(--bg)"
                  strokeWidth="1.5"
                />
              </g>
            );
          })}
        </g>
      ))}
      <AxisLabels points={points} plotWidth={plotWidth} />
    </svg>
  );
}

/** Sales count as a single accent-2 line with a dot per period. */
function SalesChart({ points }: { points: StudioRevenuePoint[] }) {
  const sales = points.map((point) => point.sales);
  const max = Math.max(1, ...sales);
  const plotWidth = CHART_WIDTH - PAD.left - PAD.right;
  const plotHeight = CHART_HEIGHT - PAD.top - PAD.bottom;

  return (
    <svg
      viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
      role="img"
      aria-label="Sales chart"
      className="h-56 w-full overflow-visible"
    >
      {[0, 0.5, 1].map((ratio) => {
        const value = Math.round(max * ratio);
        const y = PAD.top + plotHeight - ratio * plotHeight;
        return (
          <g key={ratio}>
            <line
              x1={PAD.left}
              x2={CHART_WIDTH - PAD.right}
              y1={y}
              y2={y}
              stroke="var(--line)"
              strokeWidth="1"
            />
            <text
              x={PAD.left - 8}
              y={y + 4}
              textAnchor="end"
              fontSize="10"
              fill="var(--muted)"
            >
              {value}
            </text>
          </g>
        );
      })}
      <polyline
        points={linePoints(sales, max, plotWidth, plotHeight)}
        fill="none"
        stroke="var(--accent-2)"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {points.map((point, index) => {
        const x = pointX(index, points.length, plotWidth);
        const y = PAD.top + plotHeight - (point.sales / max) * plotHeight;
        return (
          <g key={point.date}>
            <title>{`${shortDate(point.date)} · ${point.sales} sales`}</title>
            <circle cx={x} cy={y} r="6" fill="transparent" />
            <circle
              cx={x}
              cy={y}
              r="3.5"
              fill="var(--accent-2)"
              stroke="var(--bg)"
              strokeWidth="1.5"
            />
          </g>
        );
      })}
      <AxisLabels points={points} plotWidth={plotWidth} />
    </svg>
  );
}

/** First/middle/last date ticks, aligned with the line's x positions. */
function AxisLabels({
  points,
  plotWidth,
}: {
  points: StudioRevenuePoint[];
  plotWidth: number;
}) {
  return (
    <>
      {xLabels(points).map(({ index, label }) => (
        <text
          key={`${points[index]?.date}-${label}`}
          x={pointX(index, points.length, plotWidth)}
          y={CHART_HEIGHT - 8}
          textAnchor="middle"
          fontSize="10"
          fill="var(--muted)"
        >
          {label}
        </text>
      ))}
    </>
  );
}

/** First/middle/last tick labels, so dense buckets stay readable. */
function xLabels(points: StudioRevenuePoint[]): Array<{
  index: number;
  label: string;
}> {
  if (points.length === 0) {
    return [];
  }
  const indexes = [0, Math.floor((points.length - 1) / 2), points.length - 1];
  return [...new Set(indexes)].map((index) => ({
    index,
    label: shortDate(points[index].date),
  }));
}

function CouponRow({ coupon }: { coupon: StudioCouponStat }) {
  return (
    <tr className="border-b border-[var(--line)] last:border-0">
      <td className="py-3 pr-3">
        <span className="font-mono text-xs font-bold">{coupon.code}</span>
        <span className="ml-2 text-xs text-[var(--muted)]">{coupon.title}</span>
        {!coupon.active ? (
          <span className="ml-2 text-[10px] font-bold uppercase text-[var(--muted)]">
            inactive
          </span>
        ) : null}
      </td>
      <td className="py-3 pr-3 text-[var(--muted)]">
        {coupon.type === "percent"
          ? `${coupon.value}%`
          : formatUsdCents(String(coupon.value))}
      </td>
      <td className="py-3 pr-3 text-right tabular-nums">
        {coupon.uses}
        <span className="ml-1 text-xs text-[var(--muted)]">
          / {coupon.totalRedemptions}
        </span>
      </td>
      <td className="py-3 pr-3 text-right tabular-nums text-[var(--muted)]">
        {formatUsdCents(coupon.discountCents)}
      </td>
      <td className="py-3 text-right font-bold tabular-nums">
        {formatUsdCents(coupon.revenueCents)}
      </td>
    </tr>
  );
}
