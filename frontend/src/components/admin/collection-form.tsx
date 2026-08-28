"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  createAdminCollection,
  updateAdminCollection,
  type AdminCollection,
  type AdminCollectionInput,
} from "@/lib/api";
import { toastError, toastSuccess } from "@/lib/toast";
import { isFormDirty } from "@/lib/form-dirty";

interface CollectionFormProps {
  collection: AdminCollection | null;
  onSuccess: (saved: AdminCollection) => void;
  onCancel: () => void;
}

const empty = {
  name: "",
  slug: "",
  description: "",
  tagline: "",
  heroImage: "",
  image: "",
  sortOrder: "0",
  published: true,
};

export function CollectionForm({
  collection,
  onSuccess,
  onCancel,
}: CollectionFormProps) {
  const [form, setForm] = React.useState(empty);
  const [saving, setSaving] = React.useState(false);

  const baseline = React.useMemo(() => {
    if (!collection) return empty;
    return {
      name: collection.name,
      slug: collection.slug,
      description: collection.description,
      tagline: collection.tagline,
      heroImage: collection.heroImage,
      image: collection.image,
      sortOrder: String(collection.sortOrder ?? 0),
      published: collection.published,
    };
  }, [collection]);

  React.useEffect(() => {
    setForm(baseline);
  }, [baseline]);

  const hasRequired = Boolean(
    form.name.trim() &&
      form.slug.trim() &&
      form.description.trim() &&
      form.tagline.trim() &&
      form.image.trim() &&
      form.heroImage.trim(),
  );
  const canSubmit = collection
    ? hasRequired && isFormDirty(form, baseline)
    : hasRequired;

  function updateField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSubmit) return;
    const payload: AdminCollectionInput = {
      name: form.name.trim(),
      slug: form.slug.trim().toLowerCase(),
      description: form.description.trim(),
      tagline: form.tagline.trim(),
      heroImage: form.heroImage.trim(),
      image: form.image.trim(),
      sortOrder: Number(form.sortOrder) || 0,
      published: form.published,
    };

    if (!payload.name || !payload.slug || !payload.description || !payload.tagline) {
      toastError(new Error("Fill in name, slug, tagline, and description"), "Missing details");
      return;
    }

    setSaving(true);
    try {
      const saved = collection
        ? await updateAdminCollection(collection.id, payload)
        : await createAdminCollection(payload);
      toastSuccess(collection ? "Collection updated" : "Collection created", saved.name);
      onSuccess(saved);
      if (!collection) setForm(empty);
    } catch (reason) {
      toastError(reason, "Unable to save collection");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display text-xl">
          {collection ? "Edit collection page" : "Add collection page"}
        </CardTitle>
        <CardDescription>
          Page content for /collections/[slug]. The <strong>slug</strong> must
          match the Collection field on products (e.g. wedding, formal). This
          does not create product filters by itself — assign products in Admin →
          Products.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                Name
              </label>
              <Input
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                Slug (used on products)
              </label>
              <Input
                value={form.slug}
                onChange={(e) => updateField("slug", e.target.value)}
                placeholder="wedding"
                required
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Products with Collection = this slug appear on this page.
              </p>
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
              Tagline
            </label>
            <Input
              value={form.tagline}
              onChange={(e) => updateField("tagline", e.target.value)}
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
              About / description
            </label>
            <Textarea
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
              rows={4}
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                Card image path
              </label>
              <Input
                value={form.image}
                onChange={(e) => updateField("image", e.target.value)}
                placeholder="/images/collections/wedding.jpg"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                Hero image path
              </label>
              <Input
                value={form.heroImage}
                onChange={(e) => updateField("heroImage", e.target.value)}
                placeholder="/images/collections/wedding-hero.jpg"
                required
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                Sort order
              </label>
              <Input
                type="number"
                min={0}
                className="w-28"
                value={form.sortOrder}
                onChange={(e) => updateField("sortOrder", e.target.value)}
              />
            </div>
            <label className="mt-5 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => updateField("published", e.target.checked)}
              />
              Published
            </label>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant="brand" disabled={saving || !canSubmit}>
              {saving ? "Saving…" : collection ? "Update collection" : "Create collection"}
            </Button>
            {collection && (
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
