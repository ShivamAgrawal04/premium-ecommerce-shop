import { PageHeader } from "@/components/layout/page-header";
import { ProductCatalogSection } from "@/components/product/product-catalog-section";
import { generateMetadata as genMeta } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = genMeta({
  title: "Shop All",
  description:
    "Browse premium menswear for weddings, formal occasions, and everyday style.",
  path: "/shop",
});

export default function ShopPage() {
  return (
    <>
      <PageHeader
        title="Shop All"
        description="Find the right piece by collection, occasion, size, or budget."
      />
      <div className="px-6 pb-20 sm:px-10 lg:px-16 xl:px-24 2xl:px-32">
        <ProductCatalogSection />
      </div>
    </>
  );
}
