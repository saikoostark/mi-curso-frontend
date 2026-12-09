"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { inputCls } from "@/lib/ui";

export interface MultiSelectOption {
  value: string;
  label: string;
  hint?: string;
}

/**
 * Compact multi-select: a button that opens a searchable checkbox panel.
 *
 * Used by the admin filters and by the user page's group assignment. The panel
 * closes on an outside click; the selection is rendered as a short summary on
 * the button itself.
 */
export function MultiSelect({
  label,
  options,
  selected,
  onChange,
  placeholder = "Any",
  searchPlaceholder = "Search…",
}: {
  label?: string;
  options: MultiSelectOption[];
  selected: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: MouseEvent) => {
      if (
        container.current &&
        !container.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) {
      return options;
    }
    return options.filter(
      (option) =>
        option.label.toLowerCase().includes(term) ||
        option.value.toLowerCase().includes(term),
    );
  }, [options, query]);

  const summary = (() => {
    if (selected.length === 0) {
      return placeholder;
    }
    if (selected.length <= 2) {
      return options
        .filter((option) => selected.includes(option.value))
        .map((option) => option.label)
        .join(", ");
    }
    return `${selected.length} selected`;
  })();

  function toggle(value: string) {
    onChange(
      selected.includes(value)
        ? selected.filter((entry) => entry !== value)
        : [...selected, value],
    );
  }

  return (
    <div ref={container} className="relative w-full sm:max-w-xs">
      <button
        type="button"
        className={`${inputCls} flex items-center justify-between gap-2 text-left`}
        onClick={() => {
          setQuery("");
          setOpen((current) => !current);
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="min-w-0 truncate">
          {label ? (
            <span className="mr-1 text-[var(--muted)]">{label}:</span>
          ) : null}
          <span className={selected.length === 0 ? "text-[var(--muted)]" : ""}>
            {summary}
          </span>
        </span>
        <span className="text-xs text-[var(--muted)]">▾</span>
      </button>

      {open ? (
        <div className="absolute top-full left-0 z-40 mt-2 w-72 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-2 shadow-2xl">
          <input
            className={inputCls}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={searchPlaceholder}
            autoFocus
          />
          <ul className="mt-2 max-h-56 overflow-auto">
            {filtered.map((option) => {
              const checked = selected.includes(option.value);
              return (
                <li key={option.value}>
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-[var(--line)]/40">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(option.value)}
                      className="accent-[var(--accent)]"
                    />
                    <span className="min-w-0 truncate">
                      {option.label}
                      {option.hint ? (
                        <span className="ml-1 text-xs text-[var(--muted)]">
                          {option.hint}
                        </span>
                      ) : null}
                    </span>
                  </label>
                </li>
              );
            })}
            {filtered.length === 0 ? (
              <li className="px-2 py-3 text-xs text-[var(--muted)]">
                Nothing matches.
              </li>
            ) : null}
          </ul>
          {selected.length > 0 ? (
            <button
              type="button"
              className="mt-2 w-full rounded-lg px-2 py-1.5 text-left text-xs font-bold text-[var(--muted)] hover:text-[var(--accent)]"
              onClick={() => onChange([])}
            >
              Clear selection
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
