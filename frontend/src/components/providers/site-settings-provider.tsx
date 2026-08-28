"use client";

import * as React from "react";
import { setWhatsAppNumber } from "@/lib/whatsapp";
import { fallbackSiteSettings } from "@/lib/content-api";
import type { SiteSettings } from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const SiteSettingsContext = React.createContext<SiteSettings>(
  fallbackSiteSettings(),
);

export function useSiteSettings() {
  return React.useContext(SiteSettingsContext);
}

export function SiteSettingsProvider({
  children,
  initial,
}: {
  children: React.ReactNode;
  initial?: SiteSettings;
}) {
  const [settings, setSettings] = React.useState<SiteSettings>(
    initial ?? fallbackSiteSettings(),
  );

  React.useEffect(() => {
    if (initial) {
      setWhatsAppNumber(initial.whatsappNumber);
      setSettings(initial);
    }
  }, [initial]);

  React.useEffect(() => {
    if (!API_URL || initial) return;
    let cancelled = false;

    (async () => {
      try {
        const response = await fetch(`${API_URL}/content/site-settings`, {
          credentials: "omit",
          cache: "no-store",
        });
        if (!response.ok) return;
        const payload = (await response.json()) as {
          success: boolean;
          data: SiteSettings;
        };
        if (cancelled || !payload.success || !payload.data) return;
        setWhatsAppNumber(payload.data.whatsappNumber);
        setSettings(payload.data);
      } catch {
        // keep fallback
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [initial]);

  return (
    <SiteSettingsContext.Provider value={settings}>
      {children}
    </SiteSettingsContext.Provider>
  );
}
