"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";

export const LAST_BROWSE_PATH_KEY = "gentleman-last-browse-path";
export const LAST_BROWSE_SCROLL_KEY = "gentleman-last-browse-scroll";
export const PENDING_SCROLL_RESTORE_KEY = "gentleman-pending-scroll-restore";
export const SKIP_CARD_ANIM_KEY = "gentleman-skip-card-anim";

function isTrackedBrowsePath(pathname: string) {
  if (!pathname || pathname.startsWith("/products/")) return false;
  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/account") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/oauth") ||
    pathname.startsWith("/verify-email")
  ) {
    return false;
  }
  return true;
}

function currentBrowsePath(pathname: string, search: string) {
  return search ? `${pathname}?${search}` : pathname;
}

export function saveBrowseScroll(y: number) {
  try {
    sessionStorage.setItem(
      LAST_BROWSE_SCROLL_KEY,
      String(Math.max(0, Math.round(y))),
    );
  } catch {
    // ignore
  }
}

export function getStoredBrowseScroll(): number {
  try {
    const raw = sessionStorage.getItem(LAST_BROWSE_SCROLL_KEY);
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? value : 0;
  } catch {
    return 0;
  }
}

export function shouldSkipCardAnim(): boolean {
  try {
    return sessionStorage.getItem(SKIP_CARD_ANIM_KEY) === "1";
  } catch {
    return false;
  }
}

function setSkipCardAnim(active: boolean) {
  try {
    if (active) {
      sessionStorage.setItem(SKIP_CARD_ANIM_KEY, "1");
      document.documentElement.classList.add("skip-card-anim");
    } else {
      sessionStorage.removeItem(SKIP_CARD_ANIM_KEY);
      document.documentElement.classList.remove("skip-card-anim");
    }
  } catch {
    // ignore
  }
}

export function markPendingScrollRestore() {
  try {
    sessionStorage.setItem(PENDING_SCROLL_RESTORE_KEY, "1");
    setSkipCardAnim(true);
  } catch {
    // ignore
  }
}

function hasPendingScrollRestore() {
  try {
    return sessionStorage.getItem(PENDING_SCROLL_RESTORE_KEY) === "1";
  } catch {
    return false;
  }
}

function clearPendingScrollRestore() {
  try {
    sessionStorage.removeItem(PENDING_SCROLL_RESTORE_KEY);
  } catch {
    // ignore
  }
}

/** Instant jump — never animate. */
function jumpToScrollY(y: number) {
  const root = document.documentElement;
  const previous = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto";
  const maxScroll = Math.max(0, root.scrollHeight - window.innerHeight);
  window.scrollTo({
    top: Math.min(Math.max(0, y), maxScroll),
    left: 0,
    behavior: "auto",
  });
  root.style.scrollBehavior = previous;
}

/**
 * Save listing path + current scroll once (on product click).
 * No scroll listeners — keeps browsing smooth.
 */
export function snapshotBrowsePosition(pathname?: string, search = "") {
  if (typeof window === "undefined") return;
  try {
    const path = pathname || window.location.pathname;
    const query =
      search ||
      (pathname ? "" : window.location.search.replace(/^\?/, ""));
    if (isTrackedBrowsePath(path)) {
      sessionStorage.setItem(
        LAST_BROWSE_PATH_KEY,
        currentBrowsePath(path, query),
      );
    }
    saveBrowseScroll(window.scrollY);
  } catch {
    // ignore
  }
}

function pathsMatch(stored: string | null, pathname: string, search: string) {
  if (!stored) return false;
  const current = currentBrowsePath(pathname, search);
  return stored === current || stored.split("?")[0] === pathname;
}

/** Saves browse path; restores scroll only when returning from a product. */
export function BrowsePathTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();

  React.useLayoutEffect(() => {
    if (!isTrackedBrowsePath(pathname)) return;

    if (!hasPendingScrollRestore()) {
      if (shouldSkipCardAnim()) {
        setSkipCardAnim(false);
      }
      return;
    }

    const storedPath = getStoredBrowsePath();
    if (!pathsMatch(storedPath, pathname, search)) {
      clearPendingScrollRestore();
      setSkipCardAnim(false);
      return;
    }

    const targetY = getStoredBrowseScroll();
    setSkipCardAnim(true);
    jumpToScrollY(targetY);

    const t = window.setTimeout(() => {
      jumpToScrollY(targetY);
      clearPendingScrollRestore();
      setSkipCardAnim(false);
    }, 100);

    return () => window.clearTimeout(t);
  }, [pathname, search]);

  React.useEffect(() => {
    if (!isTrackedBrowsePath(pathname)) return;
    if (hasPendingScrollRestore()) return;

    try {
      sessionStorage.setItem(
        LAST_BROWSE_PATH_KEY,
        currentBrowsePath(pathname, search),
      );
    } catch {
      // ignore
    }
  }, [pathname, search]);

  return null;
}

export function getStoredBrowsePath(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return sessionStorage.getItem(LAST_BROWSE_PATH_KEY);
  } catch {
    return null;
  }
}

export function labelForBrowsePath(path: string): string {
  const pathname = path.split("?")[0] || path;

  if (pathname.startsWith("/new-arrivals")) return "Back to New Arrivals";
  if (pathname.startsWith("/collections/") && pathname !== "/collections/") {
    return "Back to Collection";
  }
  if (pathname.startsWith("/collections")) return "Back to Collections";
  if (pathname.startsWith("/wedding")) return "Back to Wedding";
  if (pathname.startsWith("/offers")) return "Back to Offers";
  if (pathname.startsWith("/shop")) return "Back to Shop";
  if (pathname === "/") return "Back to Home";
  return "Go Back";
}
