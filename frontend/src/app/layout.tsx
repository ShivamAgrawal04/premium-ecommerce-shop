import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Outfit } from "next/font/google";
import "@/styles/globals.css";
import { Suspense } from "react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { CatalogShell } from "@/components/providers/catalog-shell";
import { SessionProvider } from "@/components/providers/session-provider";
import { SiteSettingsProvider } from "@/components/providers/site-settings-provider";
import { AppToaster } from "@/components/providers/app-toaster";
import { WhatsAppFloat } from "@/components/shared/whatsapp-float";
import { BrowsePathTracker } from "@/components/product/browse-path-tracker";
import { siteConfig } from "@/config/site";
import { generateLocalBusinessJsonLd } from "@/lib/seo";
import { fetchSiteSettings } from "@/lib/content-api";

const themeInitScript = `(function(){try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme:dark)').matches)){document.documentElement.classList.add('dark')}}catch(e){}})()`;

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F4F6F8" },
    { media: "(prefers-color-scheme: dark)", color: "#0B1220" },
  ],
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: {
    default: `${siteConfig.name} — ${siteConfig.tagline}`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  metadataBase: new URL(siteConfig.url),
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: siteConfig.url,
    siteName: siteConfig.name,
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
    images: [{ url: "/images/editorial/hero.jpg", width: 1920, height: 1080 }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
    images: ["/images/editorial/hero.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = generateLocalBusinessJsonLd();
  const siteSettings = await fetchSiteSettings();

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${cormorant.variable} ${outfit.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body
        className="min-h-full flex flex-col font-sans"
        suppressHydrationWarning
      >
        <CatalogShell>
          <SiteSettingsProvider initial={siteSettings}>
            <SessionProvider>
              <Suspense fallback={null}>
                <BrowsePathTracker />
              </Suspense>
              <Header />
              <main className="flex-1">{children}</main>
              <Footer />
              <WhatsAppFloat />
            </SessionProvider>
          </SiteSettingsProvider>
        </CatalogShell>
        <AppToaster />
      </body>
    </html>
  );
}
