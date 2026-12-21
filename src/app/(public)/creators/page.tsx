"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { ProfileView } from "@/lib/types";
import { Pager } from "@/components/pager";
import { btn, cardCls, inputCls } from "@/lib/ui";
import { ownerName } from "@/lib/course";

/** Public creator directory with username search. */
export default function CreatorsPage() {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [rows, setRows] = useState<ProfileView[] | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.listProfiles({
          search: debounced || undefined,
          page,
          limit: 12,
        });
        if (!cancelled) {
          setRows(data.page);
          setTotalPages(data.pagination.totalPages);
          setTotal(data.pagination.total);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : "Could not load creators.",
          );
          setRows([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [debounced, page]);

  return (
    <div>
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
        Creators
      </h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Search people by username or name and browse what they have published.
      </p>

      <div className="relative mt-6">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-[var(--muted)]"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" strokeLinecap="round" />
        </svg>
        <input
          className={`${inputCls} w-full py-4 pr-5 pl-13 text-base`}
          placeholder="Search creators by username, first or last name…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search creators"
        />
      </div>

      <p className="mt-3 text-sm text-[var(--muted)]">
        {rows === null
          ? "Loading…"
          : `${total} creator${total === 1 ? "" : "s"}`}
      </p>

      {rows === null ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className={`${cardCls} h-40 animate-pulse opacity-60`}
            />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className={`${cardCls} mt-4 px-6 py-12 text-center`}>
          <p className="font-[family-name:var(--font-display)] text-lg font-bold">
            No creators match
          </p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Try a different username or clear the search.
          </p>
          {search ? (
            <button
              type="button"
              className={btn("secondary", "mt-5")}
              onClick={() => setSearch("")}
            >
              Clear search
            </button>
          ) : null}
        </div>
      ) : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((profile) => {
            const name = ownerName(profile);
            return (
              <li key={profile.id}>
                <Link
                  href={`/users/${profile.username}`}
                  className={`${cardCls} flex h-full flex-col p-5 transition hover:-translate-y-0.5 hover:border-[var(--accent)]/50`}
                >
                  <div className="flex items-center gap-3">
                    {profile.avatarUrl ? (
                      // SeaweedFS URLs are plain http(s); next/image cannot optimize them.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={profile.avatarUrl}
                        alt=""
                        className="size-12 shrink-0 rounded-full border border-[var(--line)] object-cover"
                      />
                    ) : (
                      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[var(--accent)] to-[var(--accent-2)] text-lg font-extrabold text-[var(--on-accent)]">
                        {name.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-[family-name:var(--font-display)] font-bold">
                        {name}
                      </p>
                      <p className="truncate text-xs font-semibold text-[var(--accent)]">
                        @{profile.username}
                      </p>
                    </div>
                  </div>
                  {profile.bio ? (
                    <p className="mt-3 line-clamp-3 flex-1 text-sm text-[var(--muted)]">
                      {profile.bio}
                    </p>
                  ) : (
                    <div className="flex-1" />
                  )}
                  <p className="mt-3 text-xs font-semibold text-[var(--muted)]">
                    {profile.publishedCourseCount} published course
                    {profile.publishedCourseCount === 1 ? "" : "s"}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <Pager page={page} totalPages={totalPages} onChange={setPage} />
    </div>
  );
}
