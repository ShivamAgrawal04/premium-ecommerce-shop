"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  getStoredBrowsePath,
  labelForBrowsePath,
  markPendingScrollRestore,
} from "@/components/product/browse-path-tracker";

export function ProductBackLink() {
  const router = useRouter();
  const [label, setLabel] = React.useState("Back to Shop");
  const [href, setHref] = React.useState("/shop");

  React.useEffect(() => {
    const stored = getStoredBrowsePath();
    if (stored) {
      setHref(stored);
      setLabel(labelForBrowsePath(stored));
      return;
    }

    try {
      const ref = document.referrer ? new URL(document.referrer) : null;
      if (ref && ref.origin === window.location.origin) {
        const full = `${ref.pathname}${ref.search}`;
        if (!ref.pathname.startsWith("/products/")) {
          setHref(full || "/shop");
          setLabel(labelForBrowsePath(full || "/shop"));
        }
      }
    } catch {
      // keep shop fallback
    }
  }, []);

  function handleClick() {
    const stored = getStoredBrowsePath();
    const target = stored || href;

    // Restore the listing scroll that was saved when the product was opened
    markPendingScrollRestore();
    // Don't let Next scroll to top first (that caused the animated jump)
    router.push(target, { scroll: false });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="inline-flex items-center gap-2 text-base text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="h-4 w-4" />
      {label}
    </button>
  );
}
