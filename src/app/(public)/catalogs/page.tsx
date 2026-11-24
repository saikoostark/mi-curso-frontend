'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FolderTree } from 'lucide-react';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import type { CatalogTreeNode } from '@/lib/types';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function CatalogsPage() {
  const [nodes, setNodes] = useState<CatalogTreeNode[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const tree = await api.getCatalogTree();
        if (!cancelled) setNodes(tree.catalogs);
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : 'Could not load catalogs.',
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!nodes) {
    return <Skeleton className="h-40 w-full" />;
  }

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Browse categories
        </h1>
        <p className="text-sm text-muted-foreground">
          Course categories, organized as a tree.
        </p>
      </div>

      {nodes.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
            <FolderTree className="size-6 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              No categories yet.
            </p>
          </CardContent>
        </Card>
      ) : (
        <ul className="grid gap-3">
          {nodes.map((node) => (
            <CatalogNode key={node.id} node={node} depth={0} />
          ))}
        </ul>
      )}
    </div>
  );
}

function CatalogNode({
  node,
  depth,
}: {
  node: CatalogTreeNode;
  depth: number;
}) {
  return (
    <li className="grid gap-1" style={{ marginLeft: depth * 16 }}>
      <Link
        href={`/courses?catalogId=${node.id}`}
        className="flex items-center gap-2 hover:underline"
      >
        <span className="font-medium">{node.name}</span>
        {node.children.length > 0 && (
          <span className="text-xs text-muted-foreground">
            {node.children.length} sub-categories
          </span>
        )}
      </Link>
      {node.description && (
        <p className="text-sm text-muted-foreground">{node.description}</p>
      )}
      {node.children.length > 0 && (
        <ul className="mt-1 grid gap-3">
          {node.children.map((child) => (
            <CatalogNode key={child.id} node={child} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}
