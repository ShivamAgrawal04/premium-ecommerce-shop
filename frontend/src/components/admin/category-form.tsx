"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  createAdminCategory,
  updateAdminCategory,
  type AdminCategory,
  type AdminCategoryInput,
} from "@/lib/api";
import { toastError, toastSuccess } from "@/lib/toast";
import { isFormDirty } from "@/lib/form-dirty";

interface CategoryFormProps {
  category: AdminCategory | null;
  onSuccess: (saved: AdminCategory) => void;
  onCancel: () => void;
}

const empty = { name: "", sortOrder: "0", published: true };

export function CategoryForm({
  category,
  onSuccess,
  onCancel,
}: CategoryFormProps) {
  const [form, setForm] = React.useState(empty);
  const [saving, setSaving] = React.useState(false);

  const baseline = React.useMemo(() => {
    if (!category) return empty;
    return {
      name: category.name,
      sortOrder: String(category.sortOrder ?? 0),
      published: category.published,
    };
  }, [category]);

  React.useEffect(() => {
    setForm(baseline);
  }, [baseline]);

  const hasRequired = Boolean(form.name.trim());
  const canSubmit = category
    ? hasRequired && isFormDirty(form, baseline)
    : hasRequired;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSubmit) return;
    const payload: AdminCategoryInput = {
      name: form.name.trim(),
      sortOrder: Number(form.sortOrder) || 0,
      published: form.published,
    };
    if (!payload.name) {
      toastError(new Error("Enter a category name"), "Missing details");
      return;
    }
    setSaving(true);
    try {
      const saved = category
        ? await updateAdminCategory(category.id, payload)
        : await createAdminCategory(payload);
      toastSuccess(category ? "Category updated" : "Category created", saved.name);
      onSuccess(saved);
      if (!category) setForm(empty);
    } catch (reason) {
      toastError(reason, "Unable to save category");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display text-xl">
          {category ? "Edit category" : "Add category"}
        </CardTitle>
        <CardDescription>
          Product types used in Admin → Products and shop filters (e.g. Sherwanis,
          Kurtas).
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-4">
          <div className="min-w-[12rem] flex-1">
            <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
              Name
            </label>
            <Input
              value={form.name}
              onChange={(e) => setForm((c) => ({ ...c, name: e.target.value }))}
              placeholder="Sherwanis"
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
              Sort
            </label>
            <Input
              type="number"
              min={0}
              className="w-24"
              value={form.sortOrder}
              onChange={(e) =>
                setForm((c) => ({ ...c, sortOrder: e.target.value }))
              }
            />
          </div>
          <label className="flex items-center gap-2 pb-2 text-sm">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) =>
                setForm((c) => ({ ...c, published: e.target.checked }))
              }
            />
            Published
          </label>
          <Button type="submit" variant="brand" disabled={saving || !canSubmit}>
            {saving ? "Saving…" : category ? "Update" : "Create"}
          </Button>
          {category && (
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
