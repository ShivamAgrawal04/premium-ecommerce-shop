"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Check,
  FolderOpen,
  LayoutDashboard,
  Package,
  Receipt,
  Settings,
  ShieldAlert,
  Star,
  Tag,
  Tags,
  Trash2,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AdminAccessGate } from "@/components/admin/admin-gate";
import { BillingPanel } from "@/components/admin/billing-panel";
import { CategoryForm } from "@/components/admin/category-form";
import { CollectionForm } from "@/components/admin/collection-form";
import { OfferForm } from "@/components/admin/offer-form";
import { ProductForm } from "@/components/admin/product-form";
import { SiteSettingsForm } from "@/components/admin/site-settings-form";
import { UsersManagement } from "@/components/admin/users-management";
import { PageHeader } from "@/components/layout/page-header";
import { useSession } from "@/components/providers/session-provider";
import { isSuperAdminUser } from "@/lib/roles";
import { cn } from "@/lib/utils";
import {
  getAdminLeads,
  getAdminProducts,
  deleteAdminProduct,
  deleteAdminCollection,
  deleteAdminCategory,
  deleteAdminOffer,
  getAdminBills,
  getAdminCategories,
  getAdminCollections,
  getAdminOffers,
  getAdminReviews,
  getAdminSiteSettings,
  getAdminUsers,
  ApiClientError,
  updateAdminLead,
  updateReviewModeration,
  updateAdminProduct,
  type AdminBill,
  type AdminCategory,
  type AdminCollection,
  type AdminLead,
  type AdminOffer,
  type AdminProduct,
  type ModerationItem,
  type SiteSettings,
  type User,
} from "@/lib/api";
import { toastError, toastInfo, toastSuccess } from "@/lib/toast";

const baseTabs = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "products", label: "Products", icon: Package },
  { id: "collections", label: "Collections", icon: FolderOpen },
  { id: "categories", label: "Categories", icon: Tags },
  { id: "offers", label: "Offers", icon: Tag },
  { id: "billing", label: "Billing", icon: Receipt },
  { id: "settings", label: "Settings", icon: Settings, superOnly: true },
  { id: "users", label: "Users", icon: UserCog, superOnly: true },
  { id: "leads", label: "Leads", icon: Users },
  { id: "reviews", label: "Reviews", icon: Star },
] as const;

type Tab = (typeof baseTabs)[number]["id"];

const availabilityLabel: Record<string, string> = {
  "in-stock": "In stock",
  limited: "Limited",
  "made-to-order": "Made to order",
};

export default function AdminPage() {
  return (
    <AdminAccessGate>
      <AdminPanel />
    </AdminAccessGate>
  );
}

function AdminPanel() {
  const router = useRouter();
  const { user: sessionUser } = useSession();
  const isSuper = isSuperAdminUser(sessionUser);
  const visibleTabs = React.useMemo(
    () =>
      baseTabs.filter(
        (item) => !("superOnly" in item && item.superOnly) || isSuper,
      ),
    [isSuper],
  );
  const [tab, setTab] = React.useState<Tab>("overview");
  const [products, setProducts] = React.useState<AdminProduct[]>([]);
  const [collections, setCollections] = React.useState<AdminCollection[]>([]);
  const [categories, setCategories] = React.useState<AdminCategory[]>([]);
  const [offers, setOffers] = React.useState<AdminOffer[]>([]);
  const [leads, setLeads] = React.useState<AdminLead[]>([]);
  const [reviews, setReviews] = React.useState<ModerationItem[]>([]);
  const [siteSettings, setSiteSettings] =
    React.useState<SiteSettings | null>(null);
  const [managedUsers, setManagedUsers] = React.useState<User[]>([]);
  const [bills, setBills] = React.useState<AdminBill[]>([]);
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [editingProductId, setEditingProductId] = React.useState<string | null>(
    null,
  );
  const [editingCollectionId, setEditingCollectionId] = React.useState<
    string | null
  >(null);
  const [editingCategoryId, setEditingCategoryId] = React.useState<
    string | null
  >(null);
  const [editingOfferId, setEditingOfferId] = React.useState<string | null>(
    null,
  );
  const formRef = React.useRef<HTMLDivElement>(null);
  const collectionFormRef = React.useRef<HTMLDivElement>(null);
  const categoryFormRef = React.useRef<HTMLDivElement>(null);
  const offerFormRef = React.useRef<HTMLDivElement>(null);
  const editingProduct = editingProductId
    ? products.find((product) => product.id === editingProductId) ?? null
    : null;
  const editingCollection = editingCollectionId
    ? collections.find((item) => item.id === editingCollectionId) ?? null
    : null;
  const editingCategory = editingCategoryId
    ? categories.find((item) => item.id === editingCategoryId) ?? null
    : null;
  const editingOffer = editingOfferId
    ? offers.find((item) => item.id === editingOfferId) ?? null
    : null;

  React.useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const [
          nextProducts,
          nextCollections,
          nextCategories,
          nextOffers,
          nextLeads,
          nextReviews,
          nextSiteSettings,
          nextBills,
          nextUsers,
        ] = await Promise.all([
          getAdminProducts(),
          getAdminCollections(),
          getAdminCategories(),
          getAdminOffers(),
          getAdminLeads(),
          getAdminReviews(),
          getAdminSiteSettings(),
          getAdminBills().catch((reason) => {
            toastError(reason, "Unable to load bills");
            return [] as AdminBill[];
          }),
          isSuperAdminUser(sessionUser)
            ? getAdminUsers().catch(() => [] as User[])
            : Promise.resolve([] as User[]),
        ]);
        if (cancelled) return;
        setProducts(nextProducts);
        setCollections(nextCollections);
        setCategories(nextCategories);
        setOffers(nextOffers);
        setLeads(nextLeads);
        setReviews(nextReviews);
        setSiteSettings(nextSiteSettings);
        setBills(nextBills);
        setManagedUsers(nextUsers);
      } catch (reason) {
        if (cancelled) return;
        if (reason instanceof ApiClientError && reason.status === 401) {
          router.replace("/login");
          return;
        }
        if (
          reason instanceof ApiClientError &&
          (reason.status === 403 ||
            reason.message.toLowerCase().includes("permission"))
        ) {
          router.replace("/");
          return;
        }
        setError(
          reason instanceof Error ? reason.message : "Unable to load admin data",
        );
        toastError(reason, "Unable to load admin data");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router, sessionUser]);

  const activeTab =
    !isSuper && (tab === "settings" || tab === "users") ? "overview" : tab;

  async function moderateReview(item: ModerationItem, approved: boolean) {
    try {
      await updateReviewModeration(item.id, approved);
      setReviews((current) =>
        current.map((review) =>
          review.id === item.id ? { ...review, approved } : review,
        ),
      );
      toastSuccess(approved ? "Review approved" : "Review rejected");
    } catch (reason) {
      toastError(reason, "Unable to update review");
    }
  }

  function startEdit(product: AdminProduct) {
    setEditingProductId(product.id);
    setTab("products");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function upsertProduct(saved: AdminProduct) {
    setProducts((current) => {
      const exists = current.some((item) => item.id === saved.id);
      return exists
        ? current.map((item) => (item.id === saved.id ? saved : item))
        : [saved, ...current];
    });
  }

  function handleProductSaved(saved: AdminProduct) {
    upsertProduct(saved);
    setEditingProductId(null);
    setTab("products");
  }

  function handleCollectionSaved(saved: AdminCollection) {
    setCollections((current) => {
      const exists = current.some((item) => item.id === saved.id);
      return exists
        ? current.map((item) => (item.id === saved.id ? saved : item))
        : [saved, ...current];
    });
    setEditingCollectionId(null);
  }

  function handleCategorySaved(saved: AdminCategory) {
    setCategories((current) => {
      const exists = current.some((item) => item.id === saved.id);
      return exists
        ? current.map((item) => (item.id === saved.id ? saved : item))
        : [saved, ...current];
    });
    setEditingCategoryId(null);
  }

  function handleOfferSaved(saved: AdminOffer) {
    setOffers((current) => {
      const exists = current.some((item) => item.id === saved.id);
      return exists
        ? current.map((item) => (item.id === saved.id ? saved : item))
        : [saved, ...current];
    });
    setEditingOfferId(null);
  }

  const stats = [
    {
      label: "Products",
      value: products.length,
      icon: Package,
      hint: `${products.filter((p) => p.published).length} published`,
    },
    {
      label: "Collections",
      value: collections.length,
      icon: FolderOpen,
      hint: `${collections.filter((c) => c.published).length} published`,
    },
    {
      label: "Offers",
      value: offers.length,
      icon: Tag,
      hint: `${offers.filter((o) => o.published).length} published`,
    },
    {
      label: "New Leads",
      value: leads.filter((l) => l.status === "new").length,
      icon: Users,
      hint: `${leads.length} total`,
    },
  ];

  if (loading) {
    return (
      <>
        <PageHeader
          title="Admin Panel"
          description="Products use Collection (occasion) + Category (type). Collection pages show products with a matching collection slug."
        />
        <div className="px-6 pb-20 sm:px-10 lg:px-16 xl:px-24 2xl:px-32">
          <div className="flex flex-col gap-8 lg:flex-row">
            <nav className="flex shrink-0 flex-row gap-1 overflow-x-auto border-b border-border pb-3 lg:w-52 lg:flex-col lg:border-b-0 lg:border-r lg:pb-0 lg:pr-6">
              {visibleTabs.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={cn(
                    "flex items-center gap-2.5 px-4 py-2.5 text-left text-sm transition-colors",
                    activeTab === id
                      ? "bg-brand text-brand-foreground"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {label}
                </button>
              ))}
            </nav>
            <div className="min-w-0 flex-1 space-y-4">
              <div className="h-8 w-48 animate-pulse bg-secondary" />
              <div className="h-40 animate-pulse bg-secondary/70" />
              <div className="h-40 animate-pulse bg-secondary/50" />
              <p className="text-sm text-muted-foreground">Loading admin data…</p>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Admin Panel"
        description="Products use Collection (occasion) + Category (type). Collection pages show products with a matching collection slug."
      />
      <div className="px-6 pb-20 sm:px-10 lg:px-16 xl:px-24 2xl:px-32">
        <div className="mb-6 border border-border bg-secondary/50 px-4 py-3 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">How filtering works</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              <strong className="text-foreground">Collection</strong> = occasion
              / edit (formal, festive…). Set on each product; pages live under
              Collections.
            </li>
            <li>
              <strong className="text-foreground">Category</strong> = product type
              (Sherwanis, Kurtas…). Manage names in the Categories tab; used in
              shop filters.
            </li>
          </ul>
        </div>
        {error && (
          <div className="mb-6 flex items-center gap-2 border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="flex flex-col gap-8 lg:flex-row">
          <nav className="flex shrink-0 flex-row gap-1 overflow-x-auto border-b border-border pb-3 lg:w-52 lg:flex-col lg:border-b-0 lg:border-r lg:pb-0 lg:pr-6">
            {visibleTabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={cn(
                  "flex items-center gap-2.5 px-4 py-2.5 text-left text-sm transition-colors",
                  activeTab === id
                    ? "bg-brand text-brand-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </button>
            ))}
          </nav>

          <div className="min-w-0 flex-1">
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {stats.map(({ label, value, icon: Icon, hint }) => (
                    <Card key={label}>
                      <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                          {label}
                        </CardTitle>
                        <Icon className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <p className="text-3xl font-semibold">{value}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {hint}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 font-display text-xl">
                      <BarChart3 className="h-5 w-5" />
                      Quick actions
                    </CardTitle>
                    <CardDescription>
                      Jump to the most common admin tasks.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-wrap gap-3">
                    <Button variant="brand" onClick={() => setTab("products")}>
                      Add product
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setTab("collections")}
                    >
                      Edit collections
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setTab("categories")}
                    >
                      Edit categories
                    </Button>
                    <Button variant="outline" onClick={() => setTab("offers")}>
                      Edit offers
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setTab("settings")}
                    >
                      Store info
                    </Button>
                    <Button variant="outline" onClick={() => setTab("leads")}>
                      View leads
                    </Button>
                  </CardContent>
                </Card>
              </div>
            )}

            {activeTab === "products" && (
              <div className="space-y-8">
                <div ref={formRef}>
                  <ProductForm
                    product={editingProduct}
                    collectionOptions={collections.map((item) => ({
                      slug: item.slug,
                      name: item.name,
                    }))}
                    categoryExtras={categories.map((c) => c.name)}
                    onSuccess={handleProductSaved}
                    onCancel={() => setEditingProductId(null)}
                  />
                </div>

                <div className="space-y-3">
                  <h2 className="font-display text-xl tracking-wide">
                    All Products ({products.length})
                  </h2>
                  {products.length === 0 ? (
                    <p className="text-muted-foreground">No products found.</p>
                  ) : (
                    products.map((product) => {
                      const thumb =
                        product.colors?.find((c) => c.images?.length)?.images?.[0] ??
                        product.images?.[0];
                      const discount =
                        product.compareAtPrice &&
                        product.compareAtPrice > product.price
                          ? Math.round(
                              ((product.compareAtPrice - product.price) /
                                product.compareAtPrice) *
                                100,
                            )
                          : null;

                      return (
                        <Card key={product.id}>
                          <CardContent className="flex flex-wrap items-center gap-4 p-4">
                            <div className="h-16 w-16 shrink-0 overflow-hidden bg-secondary">
                              {thumb ? (
                                <img
                                  src={thumb}
                                  alt=""
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                                  No img
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="font-medium">{product.name}</p>
                              <p className="text-sm text-muted-foreground">
                                {product.category} ·{" "}
                                <span className="font-medium text-foreground">
                                  ₹{product.price.toLocaleString("en-IN")}
                                </span>
                                {product.compareAtPrice &&
                                  product.compareAtPrice > product.price && (
                                    <>
                                      {" "}
                                      <span className="line-through">
                                        ₹
                                        {product.compareAtPrice.toLocaleString(
                                          "en-IN",
                                        )}
                                      </span>
                                      {discount != null && (
                                        <span className="ml-1 text-emerald-600">
                                          {discount}% off
                                        </span>
                                      )}
                                    </>
                                  )}
                              </p>
                              <p className="mt-1 text-xs text-muted-foreground">
                                {availabilityLabel[product.availability] ??
                                  product.availability}
                                {" · "}
                                {product.sizes?.length ?? 0} sizes ·{" "}
                                {product.colors?.length ?? 0} colors ·{" "}
                                <span
                                  className={
                                    product.published
                                      ? "text-emerald-600"
                                      : "text-amber-600"
                                  }
                                >
                                  {product.published ? "Published" : "Draft"}
                                </span>
                              </p>
                              {product.colors?.length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                  {product.colors.map((color) => (
                                    <span
                                      key={`${product.id}-${color.name}`}
                                      className="inline-flex items-center gap-1 border border-border px-2 py-0.5 text-xs"
                                    >
                                      <span
                                        className="h-3 w-3 rounded-full border border-border"
                                        style={{ backgroundColor: color.hex }}
                                      />
                                      {color.name}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => startEdit(product)}
                              >
                                Edit
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={async () => {
                                  try {
                                    const updated = await updateAdminProduct(
                                      product.id,
                                      { published: !product.published },
                                    );
                                    upsertProduct(updated);
                                    toastSuccess(
                                      updated.published
                                        ? "Product published"
                                        : "Product unpublished",
                                      updated.name,
                                    );
                                  } catch (reason) {
                                    setError(
                                      reason instanceof Error
                                        ? reason.message
                                        : "Unable to update product status",
                                    );
                                    toastError(
                                      reason,
                                      "Unable to update product status",
                                    );
                                  }
                                }}
                              >
                                {product.published ? "Unpublish" : "Publish"}
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={async () => {
                                  try {
                                    await deleteAdminProduct(product.id);
                                    setProducts((current) =>
                                      current.filter(
                                        (item) => item.id !== product.id,
                                      ),
                                    );
                                    if (editingProductId === product.id) {
                                      setEditingProductId(null);
                                    }
                                    toastSuccess(
                                      "Product deleted",
                                      product.name,
                                    );
                                  } catch (reason) {
                                    toastError(reason, "Unable to delete product");
                                  }
                                }}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {activeTab === "collections" && (
              <div className="space-y-8">
                <div ref={collectionFormRef}>
                  <CollectionForm
                    key={editingCollection?.id ?? "new-collection"}
                    collection={editingCollection}
                    onSuccess={handleCollectionSaved}
                    onCancel={() => setEditingCollectionId(null)}
                  />
                </div>
                <div className="space-y-3">
                  <h2 className="font-display text-xl tracking-wide">
                    Collection pages ({collections.length})
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    These control /collections/[slug] text and images. Product
                    membership comes from each product&apos;s Collection field.
                  </p>
                  {collections.length === 0 ? (
                    <p className="text-muted-foreground">No collections yet.</p>
                  ) : (
                    collections.map((collection) => (
                      <Card key={collection.id}>
                        <CardContent className="flex flex-wrap items-start justify-between gap-4 p-4">
                          <div className="min-w-0 flex-1">
                            <p className="font-medium">
                              {collection.name}{" "}
                              <span className="text-xs text-muted-foreground">
                                /{collection.slug}
                              </span>
                            </p>
                            <p className="mt-1 text-sm text-brand">
                              {collection.tagline}
                            </p>
                            <p className="mt-2 text-sm text-muted-foreground line-clamp-2">
                              {collection.description}
                            </p>
                            <p className="mt-2 text-xs uppercase tracking-wider text-muted-foreground">
                              {collection.published ? "Published" : "Hidden"}
                            </p>
                          </div>
                          <div className="flex shrink-0 gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditingCollectionId(collection.id);
                                collectionFormRef.current?.scrollIntoView({
                                  behavior: "smooth",
                                  block: "start",
                                });
                              }}
                            >
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={async () => {
                                try {
                                  await deleteAdminCollection(collection.id);
                                  setCollections((current) =>
                                    current.filter(
                                      (item) => item.id !== collection.id,
                                    ),
                                  );
                                  if (editingCollectionId === collection.id) {
                                    setEditingCollectionId(null);
                                  }
                                  toastSuccess(
                                    "Collection deleted",
                                    collection.name,
                                  );
                                } catch (reason) {
                                  toastError(
                                    reason,
                                    "Unable to delete collection",
                                  );
                                }
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeTab === "categories" && (
              <div className="space-y-8">
                <div ref={categoryFormRef}>
                  <CategoryForm
                    category={editingCategory}
                    onSuccess={handleCategorySaved}
                    onCancel={() => setEditingCategoryId(null)}
                  />
                </div>
                <div className="space-y-3">
                  <h2 className="font-display text-xl tracking-wide">
                    Categories ({categories.length})
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Product type labels used in shop filters and the product
                    form. Assign a category name on each product.
                  </p>
                  {categories.length === 0 ? (
                    <p className="text-muted-foreground">No categories yet.</p>
                  ) : (
                    categories.map((category) => (
                      <Card key={category.id}>
                        <CardContent className="flex flex-wrap items-start justify-between gap-4 p-4">
                          <div className="min-w-0 flex-1">
                            <p className="font-medium">{category.name}</p>
                            <p className="mt-2 text-xs uppercase tracking-wider text-muted-foreground">
                              Sort {category.sortOrder}
                              {" · "}
                              {category.published ? "Published" : "Hidden"}
                            </p>
                          </div>
                          <div className="flex shrink-0 gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditingCategoryId(category.id);
                                categoryFormRef.current?.scrollIntoView({
                                  behavior: "smooth",
                                  block: "start",
                                });
                              }}
                            >
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={async () => {
                                try {
                                  await deleteAdminCategory(category.id);
                                  setCategories((current) =>
                                    current.filter(
                                      (item) => item.id !== category.id,
                                    ),
                                  );
                                  if (editingCategoryId === category.id) {
                                    setEditingCategoryId(null);
                                  }
                                  toastSuccess(
                                    "Category deleted",
                                    category.name,
                                  );
                                } catch (reason) {
                                  toastError(
                                    reason,
                                    "Unable to delete category",
                                  );
                                }
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeTab === "offers" && (
              <div className="space-y-8">
                <div ref={offerFormRef}>
                  <OfferForm
                    offer={editingOffer}
                    onSuccess={handleOfferSaved}
                    onCancel={() => setEditingOfferId(null)}
                  />
                </div>
                <div className="space-y-3">
                  <h2 className="font-display text-xl tracking-wide">
                    All Offers ({offers.length})
                  </h2>
                  {offers.length === 0 ? (
                    <p className="text-muted-foreground">No offers yet.</p>
                  ) : (
                    offers.map((offer) => (
                      <Card key={offer.id}>
                        <CardContent className="flex flex-wrap items-start justify-between gap-4 p-4">
                          <div className="min-w-0 flex-1">
                            <p className="font-medium">{offer.title}</p>
                            <p className="mt-1 text-sm font-semibold text-brand">
                              {offer.discount}
                            </p>
                            <p className="mt-2 text-sm text-muted-foreground line-clamp-2">
                              {offer.description}
                            </p>
                            <p className="mt-2 text-xs text-muted-foreground">
                              {offer.code ? `Code ${offer.code} · ` : ""}
                              Valid until {offer.validUntil}
                              {offer.expiresAt
                                ? ` · Expires ${offer.expiresAt}`
                                : ""}
                              {offer.collection
                                ? ` · ${offer.collection}`
                                : ""}
                            </p>
                          </div>
                          <div className="flex shrink-0 gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditingOfferId(offer.id);
                                offerFormRef.current?.scrollIntoView({
                                  behavior: "smooth",
                                  block: "start",
                                });
                              }}
                            >
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={async () => {
                                try {
                                  await deleteAdminOffer(offer.id);
                                  setOffers((current) =>
                                    current.filter(
                                      (item) => item.id !== offer.id,
                                    ),
                                  );
                                  if (editingOfferId === offer.id) {
                                    setEditingOfferId(null);
                                  }
                                  toastSuccess("Offer deleted", offer.title);
                                } catch (reason) {
                                  toastError(reason, "Unable to delete offer");
                                }
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeTab === "billing" && (
              <BillingPanel
                bills={bills}
                products={products}
                onChange={setBills}
              />
            )}

            {activeTab === "settings" && (
              <div className="space-y-8">
                {isSuper ? (
                  siteSettings ? (
                    <SiteSettingsForm
                      settings={siteSettings}
                      onSuccess={(saved) => setSiteSettings(saved)}
                    />
                  ) : (
                    <p className="text-muted-foreground">
                      Unable to load store settings.
                    </p>
                  )
                ) : (
                  <Card>
                    <CardHeader>
                      <CardTitle>Settings locked</CardTitle>
                      <CardDescription>
                        Website settings can only be changed by the super admin.
                        Ask the super admin if you need updates to About, footer,
                        or WhatsApp number.
                      </CardDescription>
                    </CardHeader>
                  </Card>
                )}
              </div>
            )}

            {activeTab === "users" && isSuper && (
              <UsersManagement users={managedUsers} onChange={setManagedUsers} />
            )}

            {activeTab === "leads" && (
              <div className="space-y-3">
                <h2 className="font-display text-xl tracking-wide">
                  Customer Leads
                </h2>
                {leads.length === 0 ? (
                  <p className="text-muted-foreground">No leads found.</p>
                ) : (
                  leads.map((lead) => (
                    <Card key={lead.id}>
                      <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
                        <div>
                          <p className="font-medium">
                            {lead.name}{" "}
                            <span className="rounded bg-secondary px-2 py-0.5 text-xs uppercase tracking-wider text-muted-foreground">
                              {lead.type}
                            </span>
                          </p>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {lead.phone}
                            {lead.email && ` · ${lead.email}`}
                          </p>
                          {lead.message && (
                            <p className="mt-2 text-sm">{lead.message}</p>
                          )}
                        </div>
                        <select
                          className="border border-input bg-background px-3 py-2 text-sm"
                          value={lead.status}
                          onChange={async (event) => {
                            const status = event.target
                              .value as AdminLead["status"];
                            try {
                              await updateAdminLead(lead.id, status);
                              setLeads((current) =>
                                current.map((item) =>
                                  item.id === lead.id ? { ...item, status } : item,
                                ),
                              );
                              toastInfo(`Lead marked as ${status}`);
                            } catch (reason) {
                              toastError(reason, "Unable to update lead");
                            }
                          }}
                        >
                          <option value="new">New</option>
                          <option value="contacted">Contacted</option>
                          <option value="confirmed">Confirmed</option>
                        </select>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            )}

            {activeTab === "reviews" && (
              <ModerationList items={reviews} onChange={moderateReview} />
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function ModerationList({
  items,
  onChange,
}: {
  items: ModerationItem[];
  onChange: (item: ModerationItem, approved: boolean) => Promise<void>;
}) {
  const pending = items.filter((item) => !item.approved);
  const approved = items.filter((item) => item.approved);

  if (!items.length) {
    return <p className="text-muted-foreground">Nothing to moderate.</p>;
  }

  return (
    <div className="space-y-6">
      {pending.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-xl tracking-wide">
            Pending ({pending.length})
          </h2>
          <div className="space-y-3">
            {pending.map((item) => (
              <ModerationCard key={item.id} item={item} onChange={onChange} />
            ))}
          </div>
        </section>
      )}
      {approved.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-xl tracking-wide text-muted-foreground">
            Approved ({approved.length})
          </h2>
          <div className="space-y-3">
            {approved.map((item) => (
              <ModerationCard key={item.id} item={item} onChange={onChange} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function ModerationCard({
  item,
  onChange,
}: {
  item: ModerationItem;
  onChange: (item: ModerationItem, approved: boolean) => Promise<void>;
}) {
  return (
    <Card className={item.approved ? "opacity-75" : ""}>
      <CardContent className="flex items-start justify-between gap-4 p-4">
        <div>
          <p className="font-medium">{item.name}</p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {item.body}
          </p>
          <p
            className={cn(
              "mt-2 text-xs font-medium uppercase tracking-wider",
              item.approved ? "text-emerald-600" : "text-amber-600",
            )}
          >
            {item.approved ? "Approved" : "Pending"}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button
            type="button"
            size="icon"
            variant="outline"
            aria-label="Approve"
            onClick={() => onChange(item, true)}
          >
            <Check className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="outline"
            aria-label="Reject"
            onClick={() => onChange(item, false)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
