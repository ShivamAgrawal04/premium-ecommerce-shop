import { notFound } from "next/navigation";
import { ProductView } from "@/components/product/product-view";
import { ProductBackLink } from "@/components/product/product-back-link";
import { JsonLd } from "@/components/shared/json-ld";
import { enrichProduct } from "@/lib/product-media";
import { fetchCatalogProductBySlug, fetchCatalogProducts } from "@/lib/catalog-api";
import {
  generateMetadata as genMeta,
  generateProductJsonLd,
  generateBreadcrumbJsonLd,
} from "@/lib/seo";
import type { Metadata } from "next";

export const revalidate = 300;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  try {
    const products = await fetchCatalogProducts();
    return products.map((p) => ({ slug: p.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchCatalogProductBySlug(slug);
  if (!product) return { title: "Product Not Found" };
  return genMeta({
    title: product.name,
    description: product.description,
    path: `/products/${product.slug}`,
  });
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const raw = await fetchCatalogProductBySlug(slug);

  if (!raw) {
    notFound();
  }

  const product = enrichProduct(raw);

  const breadcrumbLd = generateBreadcrumbJsonLd([
    { name: "Home", url: "/" },
    { name: "Shop", url: "/shop" },
    { name: product.name, url: `/products/${product.slug}` },
  ]);

  const productLd = generateProductJsonLd({
    name: product.name,
    description: product.description,
    price: product.price,
    currency: product.currency,
    slug: product.slug,
    images: product.images,
  });

  return (
    <>
      <JsonLd id={`product-breadcrumb-${product.slug}`} data={breadcrumbLd} />
      <JsonLd id={`product-jsonld-${product.slug}`} data={productLd} />

      <div className="pb-16 pt-8 lg:pt-10">
        <div className="px-6 sm:px-10 lg:px-16 xl:px-24 2xl:px-32">
          <nav className="mb-6">
            <ProductBackLink />
          </nav>

          <ProductView product={product} />
        </div>
      </div>
    </>
  );
}
