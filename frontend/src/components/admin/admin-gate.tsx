"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/components/providers/session-provider";
import { isAdminUser } from "@/lib/roles";

type AdminAccess = "checking" | "denied" | "allowed";

/**
 * Prefer the shared session (already loaded after login) so /admin does not
 * wait on a second getCurrentUser round-trip.
 */
export function useAdminAccess() {
  const router = useRouter();
  const { user, ready } = useSession();
  const [access, setAccess] = React.useState<AdminAccess>("checking");

  React.useEffect(() => {
    if (!ready) {
      setAccess("checking");
      return;
    }

    if (isAdminUser(user)) {
      setAccess("allowed");
      return;
    }

    setAccess("denied");
    if (!user) {
      router.replace("/login");
    } else {
      router.replace("/");
    }
  }, [ready, user, router]);

  return access;
}

export function AdminAccessGate({ children }: { children: React.ReactNode }) {
  const access = useAdminAccess();

  if (access === "allowed") {
    return <>{children}</>;
  }

  if (access === "checking") {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <p className="text-sm text-muted-foreground">Opening admin…</p>
      </div>
    );
  }

  return null;
}
