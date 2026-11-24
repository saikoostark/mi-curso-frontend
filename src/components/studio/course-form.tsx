'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { centsToDollars, type FlatCatalog } from '@/lib/course';
import { courseSchema, type CourseFormInput } from '@/lib/validators';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

export interface CourseFormInitial {
  title: string;
  slug: string;
  description: string;
  priceCents: number;
  visibility: 'public' | 'private';
  catalogIds: string[];
}

/**
 * Shared create/edit course form. Emits raw `CourseFormInput`; the caller is
 * responsible for the dollar→cents conversion and the API call.
 */
export function CourseForm({
  catalogs,
  initial,
  submitLabel,
  onSubmit,
}: {
  catalogs: FlatCatalog[];
  initial?: CourseFormInitial;
  submitLabel: string;
  onSubmit: (values: CourseFormInput) => Promise<void>;
}) {
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CourseFormInput>({
    resolver: zodResolver(courseSchema),
    defaultValues: initial
      ? {
          title: initial.title,
          slug: initial.slug,
          description: initial.description,
          priceDollars: centsToDollars(initial.priceCents),
          visibility: initial.visibility,
          catalogIds: initial.catalogIds,
        }
      : {
          title: '',
          slug: '',
          description: '',
          priceDollars: '',
          visibility: 'public',
          catalogIds: [],
        },
  });

  const selectedCatalogs = useWatch({ control, name: 'catalogIds' }) ?? [];
  const visibility = useWatch({ control, name: 'visibility' }) ?? 'public';

  function toggleCatalog(id: string, checked: boolean) {
    const next = new Set(selectedCatalogs);
    if (checked) next.add(id);
    else next.delete(id);
    setValue('catalogIds', Array.from(next), { shouldDirty: true });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
      <div className="grid gap-1.5">
        <Label htmlFor="title">Title</Label>
        <Input id="title" {...register('title')} />
        {errors.title && (
          <p className="text-sm text-destructive">{errors.title.message}</p>
        )}
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="slug">Slug</Label>
        <Input id="slug" placeholder="my-course" {...register('slug')} />
        {errors.slug && (
          <p className="text-sm text-destructive">{errors.slug.message}</p>
        )}
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" rows={4} {...register('description')} />
        {errors.description && (
          <p className="text-sm text-destructive">
            {errors.description.message}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="priceDollars">Price (USD)</Label>
          <Input
            id="priceDollars"
            inputMode="decimal"
            placeholder="0"
            {...register('priceDollars')}
          />
          {errors.priceDollars && (
            <p className="text-sm text-destructive">
              {errors.priceDollars.message}
            </p>
          )}
        </div>

        <div className="grid gap-1.5">
          <Label>Visibility</Label>
          <Select
            value={visibility}
            onValueChange={(value) =>
              setValue('visibility', value as 'public' | 'private', {
                shouldDirty: true,
              })
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="public">Public</SelectItem>
              <SelectItem value="private">Private</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {catalogs.length > 0 && (
        <div className="grid gap-2">
          <Label>Categories</Label>
          <div className="grid gap-2 rounded-lg border p-3">
            {catalogs.map((catalog) => (
              <label
                key={catalog.id}
                className="flex items-center gap-2 text-sm"
                style={{ paddingLeft: `${catalog.depth * 1.25}rem` }}
              >
                <Checkbox
                  checked={selectedCatalogs.includes(catalog.id)}
                  onCheckedChange={(checked) =>
                    toggleCatalog(catalog.id, checked === true)
                  }
                />
                {catalog.name}
              </label>
            ))}
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <Button type="submit" disabled={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
