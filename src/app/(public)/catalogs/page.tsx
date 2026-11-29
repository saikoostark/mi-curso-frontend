"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { CatalogTreeNode } from "@/lib/types";
import { cardCls } from "@/lib/ui";

function TreeNode({ node }: { node: CatalogTreeNode }) {
  return (
    <li className="py-1">
      <Link
        href={`/courses?catalogId=${node.id}`}
        className="font-semibold text-[var(--text)] hover:text-[var(--accent)]"
      >
        {node.name}
      </Link>
      {node.description ? (
        <p className="text-sm text-[var(--muted)]">{node.description}</p>
      ) : null}
      {node.children.length > 0 ? (
        <ul className="mt-1 ml-4 space-y-1 border-l border-[var(--line)] pl-4">
          {node.children.map((child) => (
            <TreeNode key={child.id} node={child} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export default function CatalogsPage() {
  const [catalogs, setCatalogs] = useState<CatalogTreeNode[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const tree = await api.getCatalogTree();
        if (!cancelled) {
          setCatalogs(tree.catalogs);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError
              ? err.message
              : "Could not load catalogs.",
          );
          setCatalogs([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
        Fields of study
      </h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Browse the catalogue by field — each entry opens its filtered course
        list.
      </p>
      {catalogs === null ? (
        <div className={`${cardCls} mt-8 h-40 animate-pulse opacity-60`} />
      ) : catalogs.length === 0 ? (
        <div className={`${cardCls} mt-8 px-8 py-14 text-center`}>
          <p className="font-[family-name:var(--font-display)] text-lg font-bold">
            No catalogs yet
          </p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Admins create the field tree under /admin/catalogs.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {catalogs.map((node) => (
            <div key={node.id} className={`${cardCls} p-6`}>
              <ul>
                <TreeNode node={node} />
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
