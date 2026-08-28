import { fetchCatalogProducts } from "@/lib/catalog-api";
import { CatalogProvider } from "@/components/providers/catalog-provider";

export async function CatalogShell({ children }: { children: React.ReactNode }) {
  const initialProducts = await fetchCatalogProducts().catch(() => []);

  return (
    <CatalogProvider initialProducts={initialProducts}>{children}</CatalogProvider>
  );
}
