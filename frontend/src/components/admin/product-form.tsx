"use client";

import * as React from "react";
import { Plus, Trash2 } from "lucide-react";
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
import { ImageUpload } from "@/components/shared/image-upload";
import { cn } from "@/lib/utils";
import {
  createAdminProduct,
  updateAdminProduct,
  type AdminProduct,
  type AdminProductInput,
} from "@/lib/api";
import {
  FALLBACK_COLLECTION_OPTIONS,
  mergeCategoryOptions,
  PRODUCT_CATEGORIES,
} from "@/lib/taxonomy";
import { toastError, toastSuccess, toastWarning } from "@/lib/toast";
import { isFormDirty } from "@/lib/form-dirty";

const SIZE_OPTIONS = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "One Size",
  "28",
  "30",
  "32",
  "34",
  "36",
  "38",
  "7",
  "8",
  "9",
  "10",
  "11",
] as const;

const BADGES = ["NEW", "LIMITED", "BESTSELLER", "SALE"] as const;

type Availability = AdminProductInput["availability"];

interface ColorEntry {
  id: string;
  name: string;
  hex: string;
  images: string[];
}

interface ProductFormState {
  name: string;
  slug: string;
  description: string;
  price: string;
  compareAtPrice: string;
  category: string;
  collection: string;
  material: string;
  occasion: string;
  availability: Availability;
  badge: (typeof BADGES)[number] | "";
  sizes: string[];
  featured: boolean;
  newArrival: boolean;
  bestseller: boolean;
  published: boolean;
}

const emptyForm: ProductFormState = {
  name: "",
  slug: "",
  description: "",
  price: "",
  compareAtPrice: "",
  category: PRODUCT_CATEGORIES[0],
  collection: FALLBACK_COLLECTION_OPTIONS[0].slug,
  material: "",
  occasion: "",
  availability: "in-stock",
  badge: "",
  sizes: [],
  featured: false,
  newArrival: false,
  bestseller: false,
  published: true,
};

function newColor(partial?: Partial<Omit<ColorEntry, "id">>): ColorEntry {
  return {
    id: crypto.randomUUID(),
    name: partial?.name ?? "",
    hex: normalizeHex(partial?.hex ?? "#1B2A4A"),
    images: partial?.images ?? [],
  };
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeHex(value: string) {
  const trimmed = value.trim();
  const withHash = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
  return /^#[0-9A-Fa-f]{6}$/.test(withHash) ? withHash.toUpperCase() : "#1B2A4A";
}

function productToForm(product: AdminProduct): {
  form: ProductFormState;
  colors: ColorEntry[];
} {
  const baseColors =
    product.colors?.length > 0
      ? product.colors.map((color, index) =>
          newColor({
            name: color.name,
            hex: color.hex,
            images:
              color.images?.length
                ? [...color.images]
                : index === 0
                  ? [...(product.images ?? [])]
                  : [],
          }),
        )
      : [newColor({ images: [...(product.images ?? [])] })];

  return {
    form: {
      name: product.name,
      slug: product.slug,
      description: product.description,
      price: String(product.price),
      compareAtPrice:
        product.compareAtPrice != null ? String(product.compareAtPrice) : "",
      category: product.category,
      collection: product.collection,
      material: product.material,
      occasion: product.occasion,
      availability: product.availability,
      badge: product.badge ?? "",
      sizes: [...(product.sizes ?? [])],
      featured: Boolean(product.featured),
      newArrival: Boolean(product.newArrival),
      bestseller: Boolean(product.bestseller),
      published: Boolean(product.published),
    },
    colors: baseColors,
  };
}

function buildPayload(
  form: ProductFormState,
  colors: ColorEntry[],
): AdminProductInput {
  const price = Number(form.price);
  const compareAtPrice = form.compareAtPrice.trim()
    ? Number(form.compareAtPrice)
    : null;

  const normalizedColors = colors.map((color) => ({
    name: color.name.trim(),
    hex: normalizeHex(color.hex),
    images: [...color.images],
  }));

  const allImages = [
    ...new Set(normalizedColors.flatMap((color) => color.images)),
  ];

  return {
    slug: form.slug.trim(),
    name: form.name.trim(),
    description: form.description.trim(),
    price,
    compareAtPrice,
    category: form.category,
    collection: form.collection,
    material: form.material.trim(),
    occasion: form.occasion.trim(),
    availability: form.availability,
    images: allImages.slice(0, 12),
    sizes: [...new Set(form.sizes)],
    colors: normalizedColors,
    badge: form.badge || null,
    featured: form.featured,
    newArrival: form.newArrival,
    bestseller: form.bestseller,
    published: form.published,
  };
}

function discountPercent(price: number, compareAt: number) {
  if (!compareAt || compareAt <= price) return null;
  return Math.round(((compareAt - price) / compareAt) * 100);
}

function productDraftSnapshot(form: ProductFormState, colors: ColorEntry[]) {
  return {
    form: {
      ...form,
      sizes: [...form.sizes].sort(),
    },
    colors: colors.map((color) => ({
      name: color.name,
      hex: normalizeHex(color.hex),
      images: [...color.images],
    })),
  };
}

function isProductDraftReady(form: ProductFormState, colors: ColorEntry[]) {
  const price = Number(form.price);
  return Boolean(
    form.name.trim() &&
      form.slug.trim() &&
      form.description.trim() &&
      Number.isFinite(price) &&
      price > 0 &&
      form.sizes.length > 0 &&
      colors.length > 0 &&
      colors.every((color) => color.name.trim() && color.images.length > 0),
  );
}

interface ProductFormProps {
  product?: AdminProduct | null;
  /** From Admin → Collections (slug is what products store) */
  collectionOptions?: Array<{ slug: string; name: string }>;
  /** Extra category values already used on products */
  categoryExtras?: string[];
  onSuccess: (saved: AdminProduct) => void;
  onCancel?: () => void;
}

export function ProductForm({
  product,
  collectionOptions,
  categoryExtras = [],
  onSuccess,
  onCancel,
}: ProductFormProps) {
  const isEditing = Boolean(product);
  const collections =
    collectionOptions && collectionOptions.length > 0
      ? collectionOptions
      : [...FALLBACK_COLLECTION_OPTIONS];
  const categories = mergeCategoryOptions(categoryExtras);
  const [form, setForm] = React.useState<ProductFormState>(() => ({
    ...emptyForm,
    collection: collections[0]?.slug ?? emptyForm.collection,
    category: categories[0] ?? emptyForm.category,
  }));
  const [colors, setColors] = React.useState<ColorEntry[]>([newColor()]);
  const [baseline, setBaseline] = React.useState(() =>
    productDraftSnapshot(
      {
        ...emptyForm,
        collection: collections[0]?.slug ?? emptyForm.collection,
        category: categories[0] ?? emptyForm.category,
      },
      [newColor()],
    ),
  );
  const [slugTouched, setSlugTouched] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");
  const hydratedProductId = React.useRef<string | null>(null);

  React.useEffect(() => {
    queueMicrotask(() => {
      if (!product) {
        if (hydratedProductId.current !== null) {
          const nextForm = { ...emptyForm };
          const nextColors = [newColor()];
          setForm(nextForm);
          setColors(nextColors);
          setBaseline(productDraftSnapshot(nextForm, nextColors));
          setSlugTouched(false);
          hydratedProductId.current = null;
        }
        setError("");
        return;
      }

      if (hydratedProductId.current === product.id) {
        setForm((current) => ({ ...current, published: product.published }));
        setBaseline((current) => ({
          ...current,
          form: { ...current.form, published: product.published },
        }));
        return;
      }

      const next = productToForm(product);
      setForm(next.form);
      setColors(next.colors);
      setBaseline(productDraftSnapshot(next.form, next.colors));
      setSlugTouched(true);
      hydratedProductId.current = product.id;
      setError("");
    });
  }, [product]);

  const salePrice = Number(form.price) || 0;
  const mrp = Number(form.compareAtPrice) || 0;
  const discount = discountPercent(salePrice, mrp);
  const extraSizes = form.sizes.filter(
    (size) => !SIZE_OPTIONS.includes(size as (typeof SIZE_OPTIONS)[number]),
  );
  const draftReady = isProductDraftReady(form, colors);
  const canSubmit = isEditing
    ? draftReady &&
      isFormDirty(productDraftSnapshot(form, colors), baseline)
    : draftReady;

  function updateColor(id: string, patch: Partial<Omit<ColorEntry, "id">>) {
    setColors((current) =>
      current.map((color) =>
        color.id === id
          ? {
              ...color,
              ...patch,
              hex: patch.hex ? normalizeHex(patch.hex) : color.hex,
            }
          : color,
      ),
    );
  }

  function addColor() {
    setColors((current) => [...current, newColor({ hex: "#36454F" })]);
  }

  function removeColor(id: string) {
    setColors((current) =>
      current.length <= 1 ? current : current.filter((color) => color.id !== id),
    );
  }

  function toggleSize(size: string) {
    setForm((current) => ({
      ...current,
      sizes: current.sizes.includes(size)
        ? current.sizes.filter((item) => item !== size)
        : [...current.sizes, size],
    }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;
    setSaving(true);
    setError("");

    if (!form.sizes.length) {
      const message = "Select at least one size.";
      setError(message);
      toastWarning(message);
      setSaving(false);
      return;
    }

    const unnamedColor = colors.find((color) => !color.name.trim());
    if (unnamedColor) {
      const message = "Every color needs a name.";
      setError(message);
      toastWarning(message);
      setSaving(false);
      return;
    }

    const colorWithoutImages = colors.find((color) => !color.images.length);
    if (colorWithoutImages) {
      const message = `Upload at least one image for "${colorWithoutImages.name.trim()}".`;
      setError(message);
      toastWarning(message);
      setSaving(false);
      return;
    }

    const payload = buildPayload(form, colors);

    try {
      const saved =
        isEditing && product
          ? await updateAdminProduct(product.id, payload)
          : await createAdminProduct(payload);
      hydratedProductId.current = null;
      toastSuccess(
        isEditing ? "Product updated" : "Product created",
        saved.name,
      );
      onSuccess(saved);
    } catch (reason) {
      const message =
        reason instanceof Error ? reason.message : "Unable to save product";
      setError(message);
      toastError(reason, "Unable to save product");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display text-xl">
          {isEditing ? "Edit Product" : "Add Product"}
        </CardTitle>
        <CardDescription>
          Collection = occasion (must match Admin → Collections slug). Category =
          product type (same list as shop filters). Also set price, sizes, and
          color images below.
          {isEditing && (
            <span className="mt-1 block text-xs">
              Use Publish / Unpublish in the product list to change visibility.
            </span>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-8">
          {error && (
            <p className="border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
              {error}
            </p>
          )}

          <section className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Basic details
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Name</label>
                <Input
                  required
                  value={form.name}
                  onChange={(event) => {
                    const name = event.target.value;
                    setForm((current) => ({
                      ...current,
                      name,
                      slug: slugTouched ? current.slug : slugify(name),
                    }));
                  }}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Slug</label>
                <Input
                  required
                  value={form.slug}
                  onChange={(event) => {
                    setSlugTouched(true);
                    setForm((current) => ({
                      ...current,
                      slug: slugify(event.target.value),
                    }));
                  }}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Category{" "}
                  <span className="font-normal text-muted-foreground">
                    (product type)
                  </span>
                </label>
                <select
                  required
                  className="flex h-10 w-full border border-input bg-background px-3 text-sm"
                  value={form.category}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      category: event.target.value,
                    }))
                  }
                >
                  {!categories.includes(form.category) && form.category ? (
                    <option value={form.category}>{form.category}</option>
                  ) : null}
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-muted-foreground">
                  Same list used by shop and page filters.
                </p>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Collection{" "}
                  <span className="font-normal text-muted-foreground">
                    (occasion)
                  </span>
                </label>
                <select
                  required
                  className="flex h-10 w-full border border-input bg-background px-3 text-sm"
                  value={form.collection}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      collection: event.target.value,
                    }))
                  }
                >
                  {!collections.some((c) => c.slug === form.collection) &&
                  form.collection ? (
                    <option value={form.collection}>{form.collection}</option>
                  ) : null}
                  {collections.map((collection) => (
                    <option key={collection.slug} value={collection.slug}>
                      {collection.name} ({collection.slug})
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-muted-foreground">
                  Must match a collection slug from Admin → Collections.
                </p>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Material
                </label>
                <Input
                  required
                  placeholder="e.g. Silk Blend"
                  value={form.material}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      material: event.target.value,
                    }))
                  }
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Occasion
                </label>
                <Input
                  required
                  placeholder="e.g. wedding, formal"
                  value={form.occasion}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      occasion: event.target.value,
                    }))
                  }
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Description
              </label>
              <Textarea
                required
                rows={4}
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
              />
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Pricing
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Selling price (₹)
                </label>
                <Input
                  required
                  type="number"
                  min={0}
                  step={1}
                  placeholder="12999"
                  value={form.price}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      price: event.target.value,
                    }))
                  }
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  Actual price customers pay
                </p>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  MRP / compare-at price (₹)
                </label>
                <Input
                  type="number"
                  min={0}
                  step={1}
                  placeholder="15999"
                  value={form.compareAtPrice}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      compareAtPrice: event.target.value,
                    }))
                  }
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  Original price shown with strikethrough (optional)
                </p>
              </div>
            </div>
            {discount != null && (
              <p className="text-sm font-medium text-emerald-600">
                Discount: {discount}% off (save ₹
                {(mrp - salePrice).toLocaleString("en-IN")})
              </p>
            )}
          </section>

          <section className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Inventory & badges
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Availability
                </label>
                <select
                  className="flex h-10 w-full border border-input bg-background px-3 text-sm"
                  value={form.availability}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      availability: event.target.value as Availability,
                    }))
                  }
                >
                  <option value="in-stock">In stock</option>
                  <option value="limited">Limited stock</option>
                  <option value="made-to-order">Made to order</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Badge</label>
                <select
                  className="flex h-10 w-full border border-input bg-background px-3 text-sm"
                  value={form.badge}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      badge: event.target.value as ProductFormState["badge"],
                    }))
                  }
                >
                  <option value="">None</option>
                  {BADGES.map((badge) => (
                    <option key={badge} value={badge}>
                      {badge}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {isEditing && (
              <p className="text-sm text-muted-foreground">
                Status:{" "}
                <span
                  className={
                    form.published ? "font-medium text-emerald-600" : "font-medium text-amber-600"
                  }
                >
                  {form.published ? "Published" : "Draft"}
                </span>
              </p>
            )}
            <div className="flex flex-wrap gap-4">
              {(
                [
                  ["featured", "Featured"],
                  ["newArrival", "New arrival"],
                  ["bestseller", "Bestseller"],
                  ...(!isEditing ? [["published", "Published"] as const] : []),
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center gap-2 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={form[key]}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        [key]: event.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-[var(--brand)]"
                  />
                  {label}
                </label>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Sizes
            </h3>
            <div className="flex flex-wrap gap-2">
              {extraSizes.map((size) => (
                <button
                  key={`extra-${size}`}
                  type="button"
                  onClick={() => toggleSize(size)}
                  className={cn(
                    "border px-3 py-1.5 text-sm transition-colors",
                    "border-brand bg-brand text-brand-foreground",
                  )}
                >
                  {size}
                </button>
              ))}
              {SIZE_OPTIONS.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => toggleSize(size)}
                  className={cn(
                    "border px-3 py-1.5 text-sm transition-colors",
                    form.sizes.includes(size)
                      ? "border-brand bg-brand text-brand-foreground"
                      : "border-border text-muted-foreground hover:border-foreground/30",
                  )}
                >
                  {size}
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Colors & images
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Each color gets its own gallery on the product page.
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addColor}>
                <Plus className="mr-1 h-4 w-4" />
                Add color
              </Button>
            </div>
            <div className="space-y-4">
              {colors.map((color) => (
                <div
                  key={color.id}
                  className="space-y-4 border border-border p-4"
                >
                  <div className="flex flex-wrap items-end gap-4">
                    <div className="min-w-[140px] flex-1">
                      <label className="mb-1.5 block text-sm font-medium">
                        Color name
                      </label>
                      <Input
                        required
                        placeholder="e.g. Navy"
                        value={color.name}
                        onChange={(event) =>
                          updateColor(color.id, { name: event.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium">
                        Swatch
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={color.hex}
                          onChange={(event) =>
                            updateColor(color.id, { hex: event.target.value })
                          }
                          className="h-10 w-14 cursor-pointer border border-input bg-background"
                        />
                        <Input
                          value={color.hex}
                          onChange={(event) =>
                            updateColor(color.id, { hex: event.target.value })
                          }
                          className="w-28 font-mono text-sm uppercase"
                        />
                      </div>
                    </div>
                    {colors.length > 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label="Remove color"
                        onClick={() => removeColor(color.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  <ImageUpload
                    folder="products"
                    value={color.images}
                    onChange={(images) => updateColor(color.id, { images })}
                    maxFiles={6}
                    label={`Images for ${color.name.trim() || "this color"}`}
                  />
                </div>
              ))}
            </div>
          </section>

          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant="brand" disabled={saving || !canSubmit}>
              {saving
                ? "Saving..."
                : isEditing
                  ? "Update Product"
                  : "Create Product"}
            </Button>
            {isEditing && onCancel && (
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel edit
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
