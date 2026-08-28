"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ApiClientError, getCurrentUser } from "@/lib/api";
import { isAdminUser } from "@/lib/roles";

type AdminAccess = "checking" | "denied" | "allowed";

export function useAdminAccess() {
  const router = useRouter();
  const [access, setAccess] = React.useState<AdminAccess>("checking");

  React.useEffect(() => {
    let cancelled = false;

    getCurrentUser()
      .then((user) => {
        if (cancelled) return;

        if (!isAdminUser(user)) {
          setAccess("denied");
          router.replace("/");
          return;
        }

        setAccess("allowed");
      })
      .catch((reason) => {
        if (cancelled) return;

        setAccess("denied");
        if (reason instanceof ApiClientError && reason.status === 401) {
          router.replace("/login");
        } else {
          router.replace("/");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [router]);

  return access;
}

export function AdminAccessGate({ children }: { children: React.ReactNode }) {
  const access = useAdminAccess();

  if (access !== "allowed") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        {access === "checking" ? (
          <p className="text-sm text-muted-foreground">Checking access...</p>
        ) : null}
      </div>
    );
  }

  return <>{children}</>;
}
