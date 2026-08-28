"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { ProductImage } from "@/components/shared/product-image";
import { WishlistButton } from "@/components/product/wishlist-button";
import { cn } from "@/lib/utils";

const badgeVariant: Record<string, "new" | "limited" | "bestseller" | "sale"> = {
  NEW: "new",
  LIMITED: "limited",
  BESTSELLER: "bestseller",
  SALE: "sale",
};

interface ProductGallerySliderProps {
  images: string[];
  alt: string;
  badge?: string;
  productSlug: string;
  index: number;
  onIndexChange: (index: number) => void;
}

export function ProductGallerySlider({
  images,
  alt,
  badge,
  productSlug,
  index,
  onIndexChange,
}: ProductGallerySliderProps) {
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const skipSync = React.useRef(false);
  const drag = React.useRef<{
    pointerId: number;
    startX: number;
    startScroll: number;
    moved: boolean;
  } | null>(null);

  React.useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const width = scroller.clientWidth;
    if (!width) return;
    skipSync.current = true;
    scroller.scrollTo({ left: index * width, behavior: "auto" });
    const id = window.requestAnimationFrame(() => {
      skipSync.current = false;
    });
    return () => window.cancelAnimationFrame(id);
  }, [index, images]);

  function handleScroll() {
    const scroller = scrollerRef.current;
    if (!scroller || skipSync.current) return;
    const width = scroller.clientWidth;
    if (!width) return;
    const next = Math.round(scroller.scrollLeft / width);
    if (next !== index && next >= 0 && next < images.length) {
      onIndexChange(next);
    }
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const scroller = scrollerRef.current;
    if (!scroller) return;
    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScroll: scroller.scrollLeft,
      moved: false,
    };
    scroller.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const scroller = scrollerRef.current;
    const state = drag.current;
    if (!scroller || !state || event.pointerId !== state.pointerId) return;
    const delta = event.clientX - state.startX;
    if (Math.abs(delta) > 4) state.moved = true;
    scroller.scrollLeft = state.startScroll - delta;
  }

  function endDrag(event: React.PointerEvent<HTMLDivElement>) {
    const scroller = scrollerRef.current;
    const state = drag.current;
    if (!scroller || !state || event.pointerId !== state.pointerId) return;
    drag.current = null;
    const width = scroller.clientWidth;
    if (!width) return;
    const next = Math.round(scroller.scrollLeft / width);
    const clamped = Math.min(images.length - 1, Math.max(0, next));
    onIndexChange(clamped);
    scroller.scrollTo({ left: clamped * width, behavior: "smooth" });
  }

  return (
    <div className="relative">
      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className="flex cursor-grab snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain touch-pan-x bg-secondary select-none [scrollbar-width:none] active:cursor-grabbing [&::-webkit-scrollbar]:hidden"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        {images.map((src, i) => (
          <div
            key={`${src}-${i}`}
            className="relative aspect-[4/5] w-full min-w-full shrink-0 snap-center"
          >
            <ProductImage
              src={src}
              alt={`${alt} ${i + 1}`}
              fill
              priority={i === 0}
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="pointer-events-none object-cover"
            />
          </div>
        ))}
      </div>

      {badge && (
        <div className="pointer-events-none absolute left-3 top-3 z-10">
          <Badge variant={badgeVariant[badge]}>{badge}</Badge>
        </div>
      )}

      <WishlistButton
        productSlug={productSlug}
        className="absolute right-3 top-3 z-10 h-10 w-10 p-0 shadow-md"
        iconClassName="h-5 w-5"
      />

      {images.length > 1 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center gap-1.5">
          {images.map((_, i) => (
            <span
              key={i}
              className={cn(
                "h-1.5 rounded-full transition-all",
                i === index ? "w-4 bg-white" : "w-1.5 bg-white/55",
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}
