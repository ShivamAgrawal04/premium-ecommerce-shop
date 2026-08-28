const FALLBACK_IMAGE = "/images/editorial/hero.jpg";

/** Normalize product image paths — local `/images/...` or full storage URLs. */
export function resolveProductImageSrc(src?: string | null): string {
  if (!src?.trim()) {
    return FALLBACK_IMAGE;
  }

  const trimmed = src.trim();

  if (trimmed.startsWith("/")) {
    return trimmed;
  }

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }

  return `/${trimmed.replace(/^\/+/, "")}`;
}

export function getProductPrimaryImage(product: {
  images?: string[];
  colors?: Array<{ images?: string[] }>;
}): string {
  const fromColor = product.colors?.find((color) => color.images?.length)?.images?.[0];
  return resolveProductImageSrc(fromColor ?? product.images?.[0]);
}

export function isManagedStorageUrl(url?: string | null): boolean {
  if (!url?.trim()) return false;
  const base = process.env.NEXT_PUBLIC_STORAGE_PUBLIC_URL?.replace(/\/$/, "");
  if (!base) return false;
  return url.trim().startsWith(`${base}/`);
}

export function getProductImageRemotePatterns(): Array<{
  protocol: "https" | "http";
  hostname: string;
  pathname: string;
}> {
  const patterns: Array<{
    protocol: "https" | "http";
    hostname: string;
    pathname: string;
  }> = [
    {
      protocol: "https",
      hostname: "**.supabase.co",
      pathname: "/storage/v1/object/public/**",
    },
    {
      protocol: "https",
      hostname: "**.r2.dev",
      pathname: "/**",
    },
    {
      protocol: "https",
      hostname: "**.amazonaws.com",
      pathname: "/**",
    },
  ];

  const publicUrl = process.env.NEXT_PUBLIC_STORAGE_PUBLIC_URL;
  if (publicUrl) {
    try {
      const url = new URL(publicUrl);
      const protocol = url.protocol.replace(":", "") as "https" | "http";
      if (protocol === "https" || protocol === "http") {
        patterns.unshift({
          protocol,
          hostname: url.hostname,
          pathname: "/**",
        });
      }
    } catch {
      // ignore invalid env
    }
  }

  return patterns;
}
