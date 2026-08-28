"use client";

import * as React from "react";
import Link from "next/link";
import {
  Check,
  ChevronDown,
  Star,
  MapPin,
  Package,
  Ruler,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ProductImage } from "@/components/shared/product-image";
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon";
import { formatPrice } from "@/data/products";
import type { EnrichedProduct } from "@/lib/product-media";
import { whatsappProductInquiry } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getProductReviews, submitProductReview, type ProductReview } from "@/lib/api";
import { useSession } from "@/components/providers/session-provider";
import { ProductGallerySlider } from "@/components/product/product-gallery-slider";
import { ImageUpload } from "@/components/shared/image-upload";
import { toastError, toastSuccess } from "@/lib/toast";

const availabilityLabel: Record<string, string> = {
  "in-stock": "In Stock",
  limited: "Limited Availability",
  "made-to-order": "Made to Order",
};

interface ProductViewProps {
  product: EnrichedProduct;
}

export function ProductView({ product }: ProductViewProps) {
  const { user } = useSession();
  const signedIn = Boolean(user);
  const [colorIndex, setColorIndex] = React.useState(0);
  const [imageIndex, setImageIndex] = React.useState(0);
  const [size, setSize] = React.useState(product.sizes[0] ?? "");
  const [reviews, setReviews] = React.useState<ProductReview[]>([]);
  const [rating, setRating] = React.useState(0);
  const [reviewBody, setReviewBody] = React.useState("");
  const [reviewTitle, setReviewTitle] = React.useState("");
  const [reviewImageUrls, setReviewImageUrls] = React.useState<string[]>([]);
  const [reviewMessage, setReviewMessage] = React.useState("");

  React.useEffect(() => {
    getProductReviews(product.slug)
      .then(setReviews)
      .catch(() => undefined);
  }, [product.slug]);

  async function submitReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rating || !reviewBody.trim()) return;
    try {
      await submitProductReview(product.slug, { rating, title: reviewTitle.trim() || undefined, body: reviewBody.trim(), images: reviewImageUrls });
      setReviewMessage("Review submitted for approval.");
      toastSuccess("Review submitted", "We’ll show it after a quick check.");
      setRating(0);
      setReviewTitle("");
      setReviewBody("");
      setReviewImageUrls([]);
    } catch (reason) {
      const message =
        reason instanceof Error
          ? reason.message
          : "We couldn’t submit your review.";
      setReviewMessage(message);
      toastError(reason, "We couldn’t submit your review.");
    }
  }

  const activeColor = product.colors[colorIndex] ?? product.colors[0];
  const gallery = activeColor?.images?.length
    ? activeColor.images
    : product.images;

  const selectColor = (index: number) => {
    setColorIndex(index);
    setImageIndex(0);
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
      {/* Gallery */}
      <div className="lg:col-span-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          {gallery.length > 1 && (
            <div className="hidden w-[72px] shrink-0 flex-col gap-2 sm:flex">
              {gallery.map((img, i) => (
                <button
                  key={`${activeColor.name}-${img}-${i}`}
                  type="button"
                  onClick={() => setImageIndex(i)}
                  className={cn(
                    "relative aspect-square overflow-hidden border bg-secondary transition-colors",
                    i === imageIndex
                      ? "border-foreground"
                      : "border-transparent hover:border-border"
                  )}
                  aria-label={`View image ${i + 1}`}
                >
                  <ProductImage
                    src={img}
                    alt=""
                    fill
                    sizes="72px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <ProductGallerySlider
              images={gallery}
              alt={`${product.name} — ${activeColor.name}`}
              badge={product.badge}
              productSlug={product.slug}
              index={imageIndex}
              onIndexChange={setImageIndex}
            />

            {gallery.length > 1 && (
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1 sm:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {gallery.map((img, i) => (
                  <button
                    key={`m-${img}-${i}`}
                    type="button"
                    onClick={() => setImageIndex(i)}
                    className={cn(
                      "relative h-16 w-16 shrink-0 overflow-hidden border bg-secondary",
                      i === imageIndex ? "border-foreground" : "border-transparent"
                    )}
                    aria-label={`View image ${i + 1}`}
                  >
                    <ProductImage
                      src={img}
                      alt=""
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            <p className="mt-3 text-center text-sm text-muted-foreground">
              {activeColor.name} · {imageIndex + 1}/{gallery.length} photos
            </p>
          </div>
        </div>
      </div>

      {/* Buy box */}
      <div className="lg:col-span-7">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <p className="text-sm uppercase tracking-[0.22em] text-muted-foreground">
            {product.category}
          </p>
          <h1 className="mt-3 font-display text-4xl leading-tight tracking-wide sm:text-5xl">
            {product.name}
          </h1>

          <div className="mt-5 flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-semibold tracking-tight">
              {formatPrice(product.price)}
            </span>
            {product.compareAtPrice && (
              <>
                <span className="text-xl text-muted-foreground line-through">
                  {formatPrice(product.compareAtPrice)}
                </span>
                <span className="rounded bg-brand/15 px-2.5 py-1 text-sm font-medium text-brand">
                  Save {formatPrice(product.compareAtPrice - product.price)}
                </span>
              </>
            )}
          </div>

          <p className="mt-3 flex items-center gap-2 text-base text-emerald-700 dark:text-emerald-400">
            <Check className="h-4 w-4" />
            {availabilityLabel[product.availability]}
          </p>

          <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">
            {product.description}
          </p>

          <Separator className="my-7" />

          <div>
            <p className="mb-3 text-base font-medium">
              Color:{" "}
              <span className="font-normal text-muted-foreground">
                {activeColor.name}
              </span>
            </p>
            <div className="flex flex-wrap gap-2.5">
              {product.colors.map((color, i) => (
                <button
                  key={color.name}
                  type="button"
                  onClick={() => selectColor(i)}
                  className={cn(
                    "flex items-center gap-2.5 border px-3.5 py-2.5 text-base transition-colors",
                    i === colorIndex
                      ? "border-foreground bg-secondary"
                      : "border-border hover:border-foreground/40"
                  )}
                  aria-pressed={i === colorIndex}
                >
                  <span
                    className="h-6 w-6 rounded-full border border-black/10"
                    style={{ backgroundColor: color.hex }}
                  />
                  {color.name}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-base font-medium">
                Size:{" "}
                <span className="font-normal text-muted-foreground">{size}</span>
              </p>
              <Link
                href="/size-guide"
                className="text-sm font-medium text-brand hover:underline"
              >
                Size guide
              </Link>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {product.sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize(s)}
                  className={cn(
                    "inline-flex h-11 min-w-[3rem] items-center justify-center border px-3.5 text-base transition-colors",
                    size === s
                      ? "border-foreground bg-foreground text-background"
                      : "border-border hover:border-foreground/40"
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" variant="brand" className="min-w-[220px]">
              <a
                href={whatsappProductInquiry(product.name, {
                  size,
                  color: activeColor.name,
                })}
                target="_blank"
                rel="noopener noreferrer"
              >
                <WhatsAppIcon className="h-5 w-5" />
                Ask on WhatsApp
              </a>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/book-appointment">
                <MapPin className="h-5 w-5" />
                Book a Store Visit
              </Link>
            </Button>
          </div>

          <ul className="mt-8 grid gap-3 text-base text-muted-foreground sm:grid-cols-2">
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
              Authentic store piece — verify in person
            </li>
            <li className="flex items-start gap-2.5">
              <Package className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
              Pickup at Katra Mohalla, Bhind
            </li>
            <li className="flex items-start gap-2.5">
              <Ruler className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
              Free alteration advice in-store
            </li>
            <li className="flex items-start gap-2.5">
              <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
              Styling help on WhatsApp
            </li>
          </ul>
        </div>
      </div>

      <div className="lg:col-span-12">
        <Separator className="mb-8" />
        <div className="grid gap-4 lg:grid-cols-2">
          <DetailPanel title="Product highlights" defaultOpen>
            <ul className="space-y-3 text-base text-muted-foreground">
              {product.highlights.map((item) => (
                <li key={item} className="flex gap-2.5">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </DetailPanel>

          <DetailPanel title="Specifications" defaultOpen>
            <dl className="divide-y divide-border text-base">
              {product.specifications.map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-2 gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <dt className="text-muted-foreground">{row.label}</dt>
                  <dd className="capitalize text-foreground">{row.value}</dd>
                </div>
              ))}
            </dl>
          </DetailPanel>

          <DetailPanel title="Fit & sizing">
            <p className="text-base leading-relaxed text-muted-foreground">
              {product.fitNotes}
            </p>
            <Link
              href="/size-guide"
              className="mt-4 inline-block text-base font-medium text-brand hover:underline"
            >
              Open full size guide →
            </Link>
          </DetailPanel>

          <DetailPanel title="Care instructions">
            <ul className="list-disc space-y-2 pl-5 text-base text-muted-foreground">
              {product.careInstructions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </DetailPanel>
        </div>

        <section className="mt-10 border-t border-border pt-8" aria-labelledby="reviews-heading">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><h2 id="reviews-heading" className="font-display text-3xl tracking-wide">Ratings & Reviews</h2><p className="mt-1 text-sm text-muted-foreground">{reviews.length ? `${(reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)} out of 5 · ${reviews.length} reviews` : "No reviews yet"}</p></div>
            <div className="flex gap-1" aria-label="Average rating">{[1, 2, 3, 4, 5].map((star) => <Star key={star} className={cn("h-5 w-5", reviews.length && star <= Math.round(reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length) ? "fill-brand text-brand" : "text-muted-foreground")} />)}</div>
          </div>
          <div className="mt-6 space-y-5">{reviews.length ? reviews.map((review) => <article key={review.id} className="border-b border-border pb-5"><div className="flex items-center gap-1">{[1, 2, 3, 4, 5].map((star) => <Star key={star} className={cn("h-4 w-4", star <= review.rating ? "fill-brand text-brand" : "text-muted-foreground")} />)}<span className="ml-2 text-sm font-medium">{review.name}</span></div>{review.title && <h3 className="mt-2 font-medium">{review.title}</h3>}<p className="mt-1 text-sm leading-relaxed text-muted-foreground">{review.body}</p>{review.images.length > 0 && <div className="mt-3 flex gap-2 overflow-x-auto">{review.images.map((image) => <img key={image} src={image} alt="Customer review" className="h-20 w-20 shrink-0 object-cover" />)}</div>}</article>) : <p className="text-sm text-muted-foreground">Be the first to review this product.</p>}</div>
          {signedIn ? <form onSubmit={submitReview} className="mt-8 space-y-4 border border-border p-5"><h3 className="font-medium">Write a review</h3><div className="flex gap-1">{[1, 2, 3, 4, 5].map((star) => <button key={star} type="button" aria-label={`${star} stars`} onClick={() => setRating(star)}><Star className={cn("h-6 w-6", star <= rating ? "fill-brand text-brand" : "text-muted-foreground")} /></button>)}</div><Input placeholder="Review title (optional)" value={reviewTitle} onChange={(event) => setReviewTitle(event.target.value)} /><Textarea required placeholder="Share your experience" value={reviewBody} onChange={(event) => setReviewBody(event.target.value)} /><ImageUpload folder="reviews" value={reviewImageUrls} onChange={setReviewImageUrls} maxFiles={5} label="Review photos (optional)" /><Button type="submit" variant="brand">Submit Review</Button>{reviewMessage && <p className="text-sm text-emerald-600">{reviewMessage}</p>}</form> : <p className="mt-6 text-sm text-muted-foreground"><Link href="/login" className="text-brand hover:underline">Sign in</Link> to rate and review this product.</p>}
        </section>

        <p className="mt-8 text-center text-sm text-muted-foreground/70">
          Demo product. Contact the store for actual availability and pricing.
        </p>
      </div>
    </div>
  );
}

function DetailPanel({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details
      open={defaultOpen}
      className="group border border-border bg-card open:shadow-[var(--shadow-soft)]"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 text-base font-medium marker:content-none [&::-webkit-details-marker]:hidden sm:text-lg">
        {title}
        <ChevronDown className="h-5 w-5 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-border px-5 py-5">{children}</div>
    </details>
  );
}
