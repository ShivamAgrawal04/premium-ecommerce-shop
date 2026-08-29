"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser } from "@/lib/api";
import { useSession } from "@/components/providers/session-provider";
import { isAdminUser } from "@/lib/roles";

export default function OAuthSuccessPage() {
  const router = useRouter();
  const { adoptUser } = useSession();
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const user = await getCurrentUser();
        if (cancelled) return;
        await adoptUser(user);
        if (cancelled) return;
        router.replace(isAdminUser(user) ? "/admin" : "/account");
      } catch {
        if (!cancelled) {
          setError(
            "We couldn’t finish signing you in. Please try again.",
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router, adoptUser]);

  return (
    <div className="px-6 py-20 text-center">
      <p className="text-sm text-muted-foreground">
        {error || "Finishing sign-in..."}
      </p>
    </div>
  );
}
