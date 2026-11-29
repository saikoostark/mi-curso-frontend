"use client";

import { useEffect, useRef, useState } from "react";
import { STORAGE_KEY, THEMES } from "@/lib/themes";

/**
 * Settings-style theme picker: writes `data-theme` on <html> and persists the
 * choice (key micurso-theme). The active row is highlighted with pure CSS
 * attribute rules (see globals.css) so this component holds no theme state
 * and never mismatches the server render.
 */
export function ThemeSwitcher() {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onDocClick = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function pick(id: string) {
    const root = document.documentElement;
    root.setAttribute("data-theme", id);
    try {
      window.localStorage.setItem(STORAGE_KEY, id);
    } catch {
      /* private mode — applies for this page load only */
    }
    setOpen(false);
  }

  const families: string[] = [];
  for (const theme of THEMES) {
    if (!families.includes(theme.family)) {
      families.push(theme.family);
    }
  }

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="true"
        aria-expanded={open}
        title="Change theme"
        className="flex items-center gap-2 rounded-full border border-[var(--line)] px-3.5 py-2 text-sm font-semibold text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--text)]"
      >
        <span className="size-3.5 rounded-full bg-gradient-to-br from-[var(--accent)] to-[var(--accent-2)]" />
        <span className="hidden sm:inline">Themes</span>
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-64 rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-3 shadow-2xl shadow-black/20">
          <p className="px-2 pb-2 text-[11px] font-bold tracking-[0.2em] text-[var(--muted)] uppercase">
            Choose a theme
          </p>
          {families.map((family) => (
            <div key={family} className="mb-2 last:mb-0">
              <p className="px-2 pt-1 pb-1 text-[11px] font-semibold text-[var(--muted)]">
                {family}
              </p>
              {THEMES.filter((theme) => theme.family === family).map(
                (theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    data-theme-opt={theme.id}
                    onClick={() => pick(theme.id)}
                    className="theme-opt flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left text-sm font-medium text-[var(--text)] transition hover:bg-[var(--accent)]/10"
                  >
                    <span className="flex gap-1">
                      {theme.swatches.map((color) => (
                        <span
                          key={color}
                          className="size-3.5 rounded-full border border-[var(--line)]"
                          style={{ background: color }}
                        />
                      ))}
                    </span>
                    <span className="theme-opt-check invisible text-[var(--accent)]">
                      ●
                    </span>
                    <span>{theme.name}</span>
                  </button>
                ),
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
