"use client";

import * as React from "react";
import { getSession, getWishlist, type User } from "@/lib/api";

interface SessionContextValue {
  user: User | null;
  ready: boolean;
  wishlistSlugs: ReadonlySet<string>;
  refreshSession: () => Promise<void>;
  /** Optimistically apply login user and sync in background. Returns immediately. */
  adoptUser: (user: User) => Promise<User>;
  clearSession: () => void;
}

const SessionContext = React.createContext<SessionContextValue | null>(null);

async function loadSessionState(): Promise<{
  user: User | null;
  wishlistSlugs: ReadonlySet<string>;
}> {
  const { user } = await getSession();

  if (!user) {
    return { user: null, wishlistSlugs: new Set() };
  }

  try {
    const items = await getWishlist();
    return {
      user,
      wishlistSlugs: new Set(items.map((item) => item.product.slug)),
    };
  } catch {
    return { user, wishlistSlugs: new Set() };
  }
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<User | null>(null);
  const [wishlistSlugs, setWishlistSlugs] = React.useState<ReadonlySet<string>>(
    new Set(),
  );
  const [ready, setReady] = React.useState(false);
  /** Bumps to ignore stale in-flight session fetches after login/logout. */
  const loadIdRef = React.useRef(0);

  const refreshSession = React.useCallback(async () => {
    const loadId = ++loadIdRef.current;
    try {
      const next = await loadSessionState();
      if (loadId !== loadIdRef.current) return;
      setUser(next.user);
      setWishlistSlugs(next.wishlistSlugs);
    } catch {
      if (loadId !== loadIdRef.current) return;
      setUser(null);
      setWishlistSlugs(new Set());
    } finally {
      if (loadId === loadIdRef.current) setReady(true);
    }
  }, []);

  /**
   * Apply login/register user immediately for instant header/nav updates,
   * then reconcile with the server in the background.
   * If the server says there is no session, clear the user (prevents ghost admin after logout).
   */
  const adoptUser = React.useCallback(async (nextUser: User) => {
    const loadId = ++loadIdRef.current;
    setUser(nextUser);
    setReady(true);

    void (async () => {
      try {
        const next = await loadSessionState();
        if (loadId !== loadIdRef.current) return;
        if (!next.user) {
          setUser(null);
          setWishlistSlugs(new Set());
          return;
        }
        setUser(next.user);
        setWishlistSlugs(next.wishlistSlugs);
      } catch {
        // Keep optimistic user on transient network errors during login.
      }
    })();

    return nextUser;
  }, []);

  const clearSession = React.useCallback(() => {
    loadIdRef.current += 1;
    setUser(null);
    setWishlistSlugs(new Set());
    setReady(true);
  }, []);

  React.useEffect(() => {
    void refreshSession();

    const onWishlistUpdated = () => {
      void refreshSession();
    };
    window.addEventListener("wishlist-updated", onWishlistUpdated);
    return () => {
      window.removeEventListener("wishlist-updated", onWishlistUpdated);
    };
  }, [refreshSession]);

  const value = React.useMemo(
    () => ({
      user,
      ready,
      wishlistSlugs,
      refreshSession,
      adoptUser,
      clearSession,
    }),
    [user, ready, wishlistSlugs, refreshSession, adoptUser, clearSession],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  const context = React.useContext(SessionContext);
  if (!context) {
    throw new Error("useSession must be used within SessionProvider");
  }
  return context;
}
