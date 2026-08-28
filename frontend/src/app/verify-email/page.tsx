"use client";

import * as React from "react";
import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle, CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/layout/page-header";
import { GuestOnly } from "@/components/auth/guest-only";
import { useSession } from "@/components/providers/session-provider";
import { isAdminUser } from "@/lib/roles";
import { verifyEmail } from "@/lib/api";

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Verify Email" />
          <div className="px-6 pb-20 sm:px-10 lg:px-16 xl:px-24 2xl:px-32">
            <div className="mx-auto max-w-xl border border-border px-6 py-12 text-center sm:px-10">
              <div className="mx-auto mb-5 h-12 w-12 animate-pulse rounded-full border-4 border-brand/30 border-t-brand" />
              <p className="text-sm text-muted-foreground">
                Just a moment while we confirm your email...
              </p>
            </div>
          </div>
        </>
      }
    >
      <VerifyEmailGate />
    </Suspense>
  );
}

/** Signed-in users without a token are redirected; email-link (?token=) still works. */
function VerifyEmailGate() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  if (token) {
    return <VerifyEmailContent token={token} />;
  }

  return (
    <GuestOnly>
      <VerifyEmailContent token={null} />
    </GuestOnly>
  );
}

function VerifyEmailContent({ token }: { token: string | null }) {
  const router = useRouter();
  const { user, ready, refreshSession } = useSession();
  const [status, setStatus] = React.useState<"loading" | "success" | "error">(
    token ? "loading" : "error",
  );
  const [message, setMessage] = React.useState(
    token
      ? "Just a moment while we confirm your email..."
      : "This confirmation link is incomplete. Please open the link from your email again.",
  );

  React.useEffect(() => {
    if (!token) return;

    verifyEmail(token)
      .then(async () => {
        setStatus("success");
        setMessage("Your email is confirmed. You can use your account now.");
        await refreshSession().catch(() => undefined);
      })
      .catch(() => {
        setStatus("error");
        setMessage(
          "This confirmation link is invalid or has expired. Request a new one from your account.",
        );
      });
  }, [token, refreshSession]);

  React.useEffect(() => {
    if (!ready || !user || status !== "success") return;
    const timer = window.setTimeout(() => {
      router.replace(isAdminUser(user) ? "/admin" : "/account");
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [ready, user, status, router]);

  return (
    <>
      <PageHeader title="Verify Email" />
      <div className="px-6 pb-20 sm:px-10 lg:px-16 xl:px-24 2xl:px-32">
        <div className="mx-auto max-w-xl border border-border px-6 py-12 text-center sm:px-10">
          {status === "success" ? (
            <CheckCircle className="mx-auto mb-5 h-12 w-12 text-emerald-600" />
          ) : status === "error" ? (
            <CircleAlert className="mx-auto mb-5 h-12 w-12 text-red-600" />
          ) : (
            <div className="mx-auto mb-5 h-12 w-12 animate-pulse rounded-full border-4 border-brand/30 border-t-brand" />
          )}
          <p className="text-sm text-muted-foreground">{message}</p>
          {status === "success" && (
            <Button
              className="mt-6"
              variant="brand"
              onClick={() =>
                router.push(isAdminUser(user) ? "/admin" : "/account")
              }
            >
              {isAdminUser(user) ? "Go to Admin" : "Go to Account"}
            </Button>
          )}
          {status === "error" && (
            <Button asChild className="mt-6" variant="outline">
              <Link href={user ? "/account" : "/login"}>
                {user ? "Go to Account" : "Return to Sign In"}
              </Link>
            </Button>
          )}
        </div>
      </div>
    </>
  );
}
