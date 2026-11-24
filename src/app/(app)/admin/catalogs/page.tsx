'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import { catalogSchema, type CatalogInput } from '@/lib/validators';
import type { AdminCatalogView } from '@/lib/types';
import { AdminGate } from '@/components/admin/admin-gate';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';

export default function AdminCatalogsPage() {
  return (
    <AdminGate>
      <CatalogsList />
    </AdminGate>
  );
}

function CatalogsList() {
  const [catalogs, setCatalogs] = useState<AdminCatalogView[] | null>(null);
  const [dialog, setDialog] = useState<{
    open: boolean;
    catalog: AdminCatalogView | null;
  }>({ open: false, catalog: null });
  const [dialogKey, setDialogKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await api.admin.listCatalogs();
        if (!cancelled) setCatalogs(result.catalogs);
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : 'Could not load catalogs.',
          );
          setCatalogs([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function openDialog(catalog: AdminCatalogView | null) {
    setDialog({ open: true, catalog });
    setDialogKey((key) => key + 1);
  }

  async function reload() {
    const result = await api.admin.listCatalogs().catch(() => ({ catalogs: [] }));
    setCatalogs(result.catalogs);
  }

  async function handleDelete(catalog: AdminCatalogView) {
    if (!window.confirm(`Delete catalog "${catalog.name}"?`)) return;
    try {
      await api.admin.deleteCatalog(catalog.id);
      toast.success('Catalog deleted.');
      await reload();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not delete the catalog.',
      );
    }
  }

  if (catalogs === null) {
    return <Skeleton className="h-64 w-full" />;
  }

  return (
    <div className="grid gap-6">
      <div className="flex justify-end">
        <Button onClick={() => openDialog(null)}>
          <Plus />
          Create catalog
        </Button>
      </div>

      {catalogs.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No catalogs yet.
          </CardContent>
        </Card>
      ) : (
        <ul className="grid gap-2">
          {catalogs.map((catalog) => (
            <li key={catalog.id}>
              <div className="flex items-center gap-3 rounded-lg border px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{catalog.name}</p>
                  <p className="text-xs text-muted-foreground">
                    /{catalog.slug}
                    {catalog.parentId ? ' · child node' : ' · root node'}
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => openDialog(catalog)}>
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(catalog)}
                >
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <CatalogDialog
        key={dialogKey}
        open={dialog.open}
        catalog={dialog.catalog}
        catalogs={catalogs}
        onClose={() => setDialog({ open: false, catalog: null })}
        onSaved={async () => {
          setDialog({ open: false, catalog: null });
          await reload();
        }}
      />
    </div>
  );
}

function CatalogDialog({
  open,
  catalog,
  catalogs,
  onClose,
  onSaved,
}: {
  open: boolean;
  catalog: AdminCatalogView | null;
  catalogs: AdminCatalogView[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CatalogInput>({
    resolver: zodResolver(catalogSchema),
    defaultValues: {
      name: catalog?.name ?? '',
      slug: catalog?.slug ?? '',
      description: catalog?.description ?? '',
      parentId: catalog?.parentId ?? undefined,
    },
  });

  const parentId = useWatch({ control, name: 'parentId' });

  const parentOptions = catalogs.filter((c) => c.id !== catalog?.id);

  async function onSubmit(values: CatalogInput) {
    const payload = {
      name: values.name,
      slug: values.slug,
      description: values.description?.trim() || null,
      parentId: values.parentId || null,
    };
    try {
      if (catalog) {
        await api.admin.updateCatalog(catalog.id, payload);
      } else {
        await api.admin.createCatalog(payload);
      }
      toast.success(catalog ? 'Catalog updated.' : 'Catalog created.');
      await onSaved();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not save the catalog.',
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-svh overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{catalog ? 'Edit catalog' : 'Create catalog'}</DialogTitle>
          <DialogDescription>
            Catalogs form the course-category tree.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" {...register('name')} />
            {errors.name && (
              <p className="text-sm text-destructive">{errors.name.message}</p>
            )}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="slug">Slug</Label>
            <Input id="slug" {...register('slug')} />
            {errors.slug && (
              <p className="text-sm text-destructive">{errors.slug.message}</p>
            )}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" rows={3} {...register('description')} />
            {errors.description && (
              <p className="text-sm text-destructive">
                {errors.description.message}
              </p>
            )}
          </div>
          <div className="grid gap-1.5">
            <Label>Parent</Label>
            <Select
              value={parentId ?? 'root'}
              onValueChange={(value) =>
                setValue(
                  'parentId',
                  value === 'root' ? undefined : value,
                  { shouldDirty: true },
                )
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="root">Root (no parent)</SelectItem>
                {parentOptions.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {catalog ? 'Save' : 'Create'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
