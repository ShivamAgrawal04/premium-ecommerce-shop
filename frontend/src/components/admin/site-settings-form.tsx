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
  updateAdminSiteSettings,
  type SiteSettings,
  type SiteSettingsInput,
} from "@/lib/api";
import { toastError, toastSuccess } from "@/lib/toast";
import { isFormDirty } from "@/lib/form-dirty";

interface SiteSettingsFormProps {
  settings: SiteSettings;
  onSuccess: (saved: SiteSettings) => void;
}

export function SiteSettingsForm({
  settings,
  onSuccess,
}: SiteSettingsFormProps) {
  const [form, setForm] = React.useState(settings);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    setForm(settings);
  }, [settings]);

  const canSubmit = isFormDirty(form, settings);

  function updateField<K extends keyof SiteSettings>(
    key: K,
    value: SiteSettings[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSubmit) return;
    const payload: SiteSettingsInput = {
      tagline: form.tagline.trim(),
      description: form.description.trim(),
      aboutHeadline: form.aboutHeadline.trim(),
      aboutIntro: form.aboutIntro.trim(),
      aboutStoryTitle: form.aboutStoryTitle.trim(),
      aboutStory: form.aboutStory.trim(),
      address: form.address.trim(),
      phone: form.phone.trim(),
      whatsappNumber: form.whatsappNumber.replace(/\D/g, ""),
      email: form.email.trim(),
      hoursWeekdays: form.hoursWeekdays.trim(),
      hoursWeekends: form.hoursWeekends.trim(),
    };

    setSaving(true);
    try {
      const saved = await updateAdminSiteSettings(payload);
      toastSuccess("Store info updated", "About page and footer will use these details");
      onSuccess(saved);
    } catch (reason) {
      toastError(reason, "Unable to save store info");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display text-xl">Store & About</CardTitle>
        <CardDescription>
          Changes apply to the About page, footer, and WhatsApp chat buttons
          across the site.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <section className="space-y-4">
            <h3 className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
              Footer / brand
            </h3>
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
                Short description (footer)
              </label>
              <Textarea
                value={form.description}
                onChange={(e) => updateField("description", e.target.value)}
                rows={3}
                required
              />
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
              About page
            </h3>
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                Headline (use line break with Enter)
              </label>
              <Textarea
                value={form.aboutHeadline}
                onChange={(e) => updateField("aboutHeadline", e.target.value)}
                rows={2}
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                Intro
              </label>
              <Textarea
                value={form.aboutIntro}
                onChange={(e) => updateField("aboutIntro", e.target.value)}
                rows={2}
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                Story title
              </label>
              <Input
                value={form.aboutStoryTitle}
                onChange={(e) => updateField("aboutStoryTitle", e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                Story (paragraphs separated by blank line)
              </label>
              <Textarea
                value={form.aboutStory}
                onChange={(e) => updateField("aboutStory", e.target.value)}
                rows={6}
                required
              />
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
              Contact & WhatsApp
            </h3>
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                Address
              </label>
              <Textarea
                value={form.address}
                onChange={(e) => updateField("address", e.target.value)}
                rows={2}
                required
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                  Phone (display)
                </label>
                <Input
                  value={form.phone}
                  onChange={(e) => updateField("phone", e.target.value)}
                  placeholder="+91 93997 39395"
                  required
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                  WhatsApp number
                </label>
                <Input
                  value={form.whatsappNumber}
                  onChange={(e) => updateField("whatsappNumber", e.target.value)}
                  placeholder="919399739395"
                  required
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  Digits only with country code (no + or spaces).
                </p>
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                Email
              </label>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
                required
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                  Hours (Mon–Fri)
                </label>
                <Input
                  value={form.hoursWeekdays}
                  onChange={(e) => updateField("hoursWeekdays", e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                  Hours (Sat–Sun)
                </label>
                <Input
                  value={form.hoursWeekends}
                  onChange={(e) => updateField("hoursWeekends", e.target.value)}
                  required
                />
              </div>
            </div>
          </section>

          <Button type="submit" variant="brand" disabled={saving || !canSubmit}>
            {saving ? "Saving…" : "Save store info"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
