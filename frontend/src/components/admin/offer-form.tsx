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
  createAdminOffer,
  updateAdminOffer,
  type AdminOffer,
  type AdminOfferInput,
} from "@/lib/api";
import { toastError, toastSuccess } from "@/lib/toast";
import { isFormDirty } from "@/lib/form-dirty";

interface OfferFormProps {
  offer: AdminOffer | null;
  onSuccess: (saved: AdminOffer) => void;
  onCancel: () => void;
}

const empty = {
  title: "",
  description: "",
  discount: "",
  collection: "",
  code: "",
  validUntil: "",
  expiresAt: "",
  terms: "",
  sortOrder: "0",
  published: true,
};

export function OfferForm({ offer, onSuccess, onCancel }: OfferFormProps) {
  const [form, setForm] = React.useState(empty);
  const [saving, setSaving] = React.useState(false);

  const baseline = React.useMemo(() => {
    if (!offer) return empty;
    return {
      title: offer.title,
      description: offer.description,
      discount: offer.discount,
      collection: offer.collection ?? "",
      code: offer.code ?? "",
      validUntil: offer.validUntil,
      expiresAt: offer.expiresAt ?? "",
      terms: offer.terms ?? "",
      sortOrder: String(offer.sortOrder ?? 0),
      published: offer.published,
    };
  }, [offer]);

  React.useEffect(() => {
    setForm(baseline);
  }, [baseline]);

  const hasRequired = Boolean(
    form.title.trim() && form.description.trim() && form.discount.trim(),
  );
  const canSubmit = offer
    ? hasRequired && isFormDirty(form, baseline)
    : hasRequired;

  function updateField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSubmit) return;
    const payload: AdminOfferInput = {
      title: form.title.trim(),
      description: form.description.trim(),
      discount: form.discount.trim(),
      collection: form.collection.trim() || null,
      code: form.code.trim() || null,
      validUntil:
        form.validUntil.trim() ||
        (form.expiresAt ? `Valid until ${form.expiresAt}` : "While stocks last"),
      expiresAt: form.expiresAt.trim() || null,
      terms: form.terms.trim(),
      sortOrder: Number(form.sortOrder) || 0,
      published: form.published,
    };

    if (!payload.title || !payload.description || !payload.discount) {
      toastError(new Error("Fill in title, discount, and description"), "Missing details");
      return;
    }

    setSaving(true);
    try {
      const saved = offer
        ? await updateAdminOffer(offer.id, payload)
        : await createAdminOffer(payload);
      toastSuccess(offer ? "Offer updated" : "Offer created", saved.title);
      onSuccess(saved);
      if (!offer) setForm(empty);
    } catch (reason) {
      toastError(reason, "Unable to save offer");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display text-xl">
          {offer ? "Edit offer" : "Add offer"}
        </CardTitle>
        <CardDescription>
          Set an end date so the coupon stops after that day. Add terms for the
          info (i) button on the offers page.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                Title
              </label>
              <Input
                value={form.title}
                onChange={(e) => updateField("title", e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                Discount label
              </label>
              <Input
                value={form.discount}
                onChange={(e) => updateField("discount", e.target.value)}
                placeholder="Up to 20% Off"
                required
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
              Description
            </label>
            <Textarea
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
              rows={3}
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                Collection slug
              </label>
              <Input
                value={form.collection}
                onChange={(e) => updateField("collection", e.target.value)}
                placeholder="wedding"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                Promo code
              </label>
              <Input
                value={form.code}
                onChange={(e) => updateField("code", e.target.value)}
                placeholder="WEDDING20"
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                End date (coupon stops after this day)
              </label>
              <Input
                type="date"
                value={form.expiresAt}
                onChange={(e) => updateField("expiresAt", e.target.value)}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Leave empty for no hard expiry (e.g. while stocks last).
              </p>
            </div>
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                Display text
              </label>
              <Input
                value={form.validUntil}
                onChange={(e) => updateField("validUntil", e.target.value)}
                placeholder="Valid until 31 March 2026"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
              Terms &amp; conditions
            </label>
            <Textarea
              value={form.terms}
              onChange={(e) => updateField("terms", e.target.value)}
              rows={4}
              placeholder="Shown when shoppers tap the (i) icon on this offer."
            />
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
              {saving ? "Saving…" : offer ? "Update offer" : "Create offer"}
            </Button>
            {offer && (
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
