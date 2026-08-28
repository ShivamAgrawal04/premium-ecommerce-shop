"use client";

import * as React from "react";
import type { Product } from "@/data/products";
import { fetchCatalogProductsClient } from "@/lib/catalog-api";
import { toastError } from "@/lib/toast";

interface CatalogContextValue {
  products: Product[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const CatalogContext = React.createContext<CatalogContextValue | null>(null);

export function CatalogProvider({
  children,
  initialProducts = [],
}: {
  children: React.ReactNode;
  initialProducts?: Product[];
}) {
  const hasInitial = initialProducts.length > 0;
  const [products, setProducts] = React.useState<Product[]>(initialProducts);
  const [loading, setLoading] = React.useState(!hasInitial);
  const [error, setError] = React.useState<string | null>(null);

  const refresh = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const next = await fetchCatalogProductsClient();
      setProducts(next);
    } catch (reason) {
      const message =
        reason instanceof Error ? reason.message : "We couldn’t load the collection.";
      setError(message);
      setProducts([]);
      toastError(reason, "We couldn’t load the collection.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (hasInitial) return;

    let cancelled = false;

    (async () => {
      try {
        const next = await fetchCatalogProductsClient();
        if (!cancelled) setProducts(next);
      } catch (reason) {
        if (cancelled) return;
        const message =
          reason instanceof Error
            ? reason.message
            : "We couldn’t load the collection.";
        setError(message);
        setProducts([]);
        toastError(reason, "We couldn’t load the collection.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hasInitial]);

  const value = React.useMemo(
    () => ({ products, loading, error, refresh }),
    [products, loading, error, refresh],
  );

  return (
    <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
  );
}

export function useCatalog() {
  const context = React.useContext(CatalogContext);
  if (!context) {
    throw new Error("useCatalog must be used within CatalogProvider");
  }
  return context;
}
