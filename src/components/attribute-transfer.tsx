"use client";

import { useState } from "react";
import type { AttributeView } from "@/lib/types";
import { btn, cardCls, chipCls, inputCls } from "@/lib/ui";

/** One row of a transfer table. `key` identifies the grant. */
export interface TransferItem {
  key: string;
  title: string;
  subtitle?: string;
}

export interface TransferLabels {
  availableTitle?: string;
  grantedTitle?: string;
  searchAvailable?: string;
  searchGranted?: string;
  emptyAvailable?: string;
  emptyGranted?: string;
  inheritedHint?: string;
}

/**
 * Two side-by-side tables: grantable on the left, granted on the right, with an
 * arrow action that moves a row between them.
 *
 * `inherited` lists granted keys that cannot be revoked here (they come from a
 * group membership); the row shows where it comes from instead of an action.
 */
export function TransferTables({
  items,
  granted,
  inherited = [],
  onGrant,
  onRevoke,
  busy,
  labels = {},
}: {
  items: TransferItem[];
  granted: string[];
  inherited?: string[];
  onGrant: (key: string) => void;
  onRevoke: (key: string) => void;
  busy?: boolean;
  labels?: TransferLabels;
}) {
  const [leftQuery, setLeftQuery] = useState("");
  const [rightQuery, setRightQuery] = useState("");

  const {
    availableTitle = "Available",
    grantedTitle = "Granted",
    searchAvailable = "Search…",
    searchGranted = "Search granted…",
    emptyAvailable = "Nothing to grant.",
    emptyGranted = "Nothing granted yet.",
    inheritedHint = "Granted through a group",
  } = labels;

  const inheritedSet = new Set(inherited);
  const byKey = new Map(items.map((item) => [item.key, item]));

  const matches = (item: TransferItem, term: string) => {
    const trimmed = term.trim().toLowerCase();
    if (!trimmed) {
      return true;
    }
    return (
      item.title.toLowerCase().includes(trimmed) ||
      (item.subtitle ?? "").toLowerCase().includes(trimmed)
    );
  };

  const available = items.filter(
    (item) => !granted.includes(item.key) && matches(item, leftQuery),
  );

  const grantedRows = [...granted]
    .sort()
    .map((key) => byKey.get(key) ?? { key, title: key })
    .filter((item) => matches(item, rightQuery));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className={cardCls}>
        <header className="flex items-center justify-between gap-2 border-b border-[var(--line)] px-4 py-3">
          <h3 className="text-xs font-bold tracking-[0.2em] text-[var(--muted)] uppercase">
            {availableTitle} ({available.length})
          </h3>
        </header>
        <div className="p-3">
          <input
            className={inputCls}
            placeholder={searchAvailable}
            value={leftQuery}
            onChange={(event) => setLeftQuery(event.target.value)}
          />
        </div>
        <ul className="max-h-80 overflow-auto px-3 pb-3">
          {available.map((item) => (
            <li
              key={item.key}
              className="flex items-center justify-between gap-3 rounded-xl px-2 py-2 hover:bg-[var(--line)]/30"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{item.title}</p>
                {item.subtitle ? (
                  <p className="truncate text-xs text-[var(--muted)]">
                    {item.subtitle}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                className={btn("secondary", "px-3 py-1 text-xs")}
                disabled={busy}
                onClick={() => onGrant(item.key)}
                title={`Grant ${item.title}`}
              >
                Grant →
              </button>
            </li>
          ))}
          {available.length === 0 ? (
            <li className="px-2 py-4 text-xs text-[var(--muted)]">
              {emptyAvailable}
            </li>
          ) : null}
        </ul>
      </section>

      <section className={cardCls}>
        <header className="flex items-center justify-between gap-2 border-b border-[var(--line)] px-4 py-3">
          <h3 className="text-xs font-bold tracking-[0.2em] text-[var(--muted)] uppercase">
            {grantedTitle} ({grantedRows.length})
          </h3>
        </header>
        <div className="p-3">
          <input
            className={inputCls}
            placeholder={searchGranted}
            value={rightQuery}
            onChange={(event) => setRightQuery(event.target.value)}
          />
        </div>
        <ul className="max-h-80 overflow-auto px-3 pb-3">
          {grantedRows.map((item) => {
            const viaGroup = inheritedSet.has(item.key);
            return (
              <li
                key={item.key}
                className="flex items-center justify-between gap-3 rounded-xl px-2 py-2 hover:bg-[var(--line)]/30"
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-2 truncate text-sm font-bold">
                    {item.title}
                    {viaGroup ? (
                      <span className={chipCls} title={inheritedHint}>
                        via group
                      </span>
                    ) : null}
                  </p>
                  {item.subtitle ? (
                    <p className="truncate text-xs text-[var(--muted)]">
                      {item.subtitle}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  className={btn("ghost", "px-3 py-1 text-xs text-red-500")}
                  disabled={busy || viaGroup}
                  onClick={() => onRevoke(item.key)}
                  title={
                    viaGroup
                      ? inheritedHint
                      : `Revoke ${item.title}`
                  }
                >
                  ← Revoke
                </button>
              </li>
            );
          })}
          {grantedRows.length === 0 ? (
            <li className="px-2 py-4 text-xs text-[var(--muted)]">
              {emptyGranted}
            </li>
          ) : null}
        </ul>
      </section>
    </div>
  );
}

/** Attribute table pair: the catalog on the left, the granted keys on the right. */
export function AttributeTransfer({
  attributes,
  granted,
  inherited = [],
  onGrant,
  onRevoke,
  busy,
}: {
  attributes: AttributeView[];
  granted: string[];
  inherited?: string[];
  onGrant: (key: string) => void;
  onRevoke: (key: string) => void;
  busy?: boolean;
}) {
  return (
    <TransferTables
      items={attributes.map((attribute) => ({
        key: attribute.key,
        title: attribute.key,
        subtitle: attribute.description,
      }))}
      granted={granted}
      inherited={inherited}
      onGrant={onGrant}
      onRevoke={onRevoke}
      busy={busy}
      labels={{
        availableTitle: "Available attributes",
        grantedTitle: "Granted attributes",
        searchAvailable: "Search attributes…",
        searchGranted: "Search granted attributes…",
      }}
    />
  );
}
