"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/components/providers/session-provider";
import { isAdminUser } from "@/lib/roles";

/**
 * Blocks auth pages (login / register / etc.) for already signed-in users.
 * Admins go to /admin; everyone else to their account.
 */
export function GuestOnly({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, ready } = useSession();

  React.useEffect(() => {
    if (!ready || !user) return;
    router.replace(isAdminUser(user) ? "/admin" : "/account");
  }, [ready, user, router]);

  if (!ready) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <p className="text-sm text-muted-foreground">Checking session…</p>
      </div>
    );
  }

  if (user) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <p className="text-sm text-muted-foreground">You’re already signed in. Redirecting…</p>
      </div>
    );
  }

  return <>{children}</>;
}
