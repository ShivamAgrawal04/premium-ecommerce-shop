"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { addToWishlist, removeFromWishlist } from "@/lib/api";
import { useSession } from "@/components/providers/session-provider";
import { toastError, toastSuccess } from "@/lib/toast";
import { cn } from "@/lib/utils";

interface WishlistButtonProps {
  productSlug: string;
  className?: string;
  iconClassName?: string;
}

export function WishlistButton({
  productSlug,
  className,
  iconClassName,
}: WishlistButtonProps) {
  const router = useRouter();
  const { user, wishlistSlugs, refreshSession } = useSession();
  const [busy, setBusy] = React.useState(false);
  const wishlisted = wishlistSlugs.has(productSlug);

  async function toggleWishlist(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();

    if (!user) {
      router.push("/login");
      return;
    }

    if (busy) return;
    setBusy(true);

    try {
      if (wishlisted) {
        await removeFromWishlist(productSlug);
        toastSuccess("Removed from your wishlist");
      } else {
        await addToWishlist(productSlug);
        toastSuccess("Saved to your wishlist");
      }
      await refreshSession();
      window.dispatchEvent(new CustomEvent("wishlist-updated"));
    } catch (reason) {
      toastError(reason, "We couldn’t update your wishlist.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
      aria-pressed={wishlisted}
      disabled={busy}
      onClick={toggleWishlist}
      className={cn(
        "inline-flex items-center justify-center rounded-full bg-background/90 p-2 text-foreground shadow-sm backdrop-blur-sm transition-colors hover:bg-background disabled:opacity-60",
        className,
      )}
    >
      <Heart
        className={cn(
          "h-4 w-4 transition-colors",
          wishlisted ? "fill-red-500 text-red-500" : "text-foreground",
          iconClassName,
        )}
      />
    </button>
  );
}
