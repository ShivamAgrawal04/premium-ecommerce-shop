"use client";

import * as React from "react";
import { Suspense } from "react";
import { ProductImage } from "@/components/shared/product-image";
import { getProductPrimaryImage } from "@/lib/product-image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  Heart,
  KeyRound,
  LogOut,
  MailCheck,
  Save,
  Shield,
  ShieldAlert,
  ShoppingBag,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ImageUpload } from "@/components/shared/image-upload";
import { PageHeader } from "@/components/layout/page-header";
import { formatPrice } from "@/data/products";
import { isVerifiedUser } from "@/lib/user-verification";
import { isAdminUser } from "@/lib/roles";
import { cn } from "@/lib/utils";
import {
  ApiClientError,
  changePassword,
  getAuthConfig,
  getCurrentUser,
  getWishlist,
  logout,
  removeFromWishlist,
  resendVerification,
  updateProfile,
  type User,
  type WishlistItem,
} from "@/lib/api";
import { toastError, toastInfo, toastSuccess } from "@/lib/toast";
import { useSession } from "@/components/providers/session-provider";

const accountTabs = [
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "wishlist", label: "Wishlist", icon: Heart },
  { id: "security", label: "Security", icon: KeyRound },
] as const;

type AccountTab = (typeof accountTabs)[number]["id"];

function parseAccountTab(value: string | null): AccountTab | null {
  if (value === "wishlist" || value === "security" || value === "profile") {
    return value;
  }
  return null;
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="My Account" />
          <div className="px-6 pb-20 sm:px-10 lg:px-16 xl:px-24 2xl:px-32">
            <div className="mx-auto max-w-6xl animate-pulse space-y-6">
              <div className="h-10 w-48 rounded-md bg-secondary" />
              <div className="h-64 rounded-md bg-secondary/60" />
            </div>
          </div>
        </>
      }
    >
      <AccountPageContent />
    </Suspense>
  );
}

function AccountPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    user: sessionUser,
    ready: sessionReady,
    adoptUser,
    clearSession,
  } = useSession();
  const [localTab, setLocalTab] = React.useState<AccountTab>("profile");
  const tab = parseAccountTab(searchParams.get("tab")) ?? localTab;
  const [user, setUser] = React.useState<User | null>(sessionUser);
  const [name, setName] = React.useState(sessionUser?.name ?? "");
  const [avatarUrl, setAvatarUrl] = React.useState<string | null>(
    sessionUser?.avatarUrl ?? null,
  );
  const [message, setMessage] = React.useState("");
  const [error, setError] = React.useState("");
  const [loadingError, setLoadingError] = React.useState("");
  const [config, setConfig] = React.useState<Awaited<
    ReturnType<typeof getAuthConfig>
  > | null>(null);
  const [passwords, setPasswords] = React.useState({
    currentPassword: "",
    newPassword: "",
  });
  const [passwordMessage, setPasswordMessage] = React.useState("");
  const [passwordError, setPasswordError] = React.useState("");
  const [wishlist, setWishlist] = React.useState<WishlistItem[]>([]);
  const [wishlistLoading, setWishlistLoading] = React.useState(true);

  const displayUser = user ?? sessionUser;
  const verified = displayUser ? isVerifiedUser(displayUser) : false;
  const isAdmin = isAdminUser(displayUser);

  React.useEffect(() => {
    let cancelled = false;

    getAuthConfig()
      .then((next) => {
        if (!cancelled) setConfig(next);
      })
      .catch(() => undefined);

    if (!sessionReady) return;

    if (!sessionUser) {
      router.replace("/login");
      return () => {
        cancelled = true;
      };
    }

    // Soft refresh profile in background; session already paints the page.
    getCurrentUser()
      .then(async (currentUser) => {
        if (cancelled) return;
        setUser(currentUser);
        setName(currentUser.name ?? "");
        setAvatarUrl(currentUser.avatarUrl ?? null);
        await adoptUser(currentUser).catch(() => undefined);

        if (isVerifiedUser(currentUser)) {
          getWishlist()
            .then((items) => {
              if (!cancelled) setWishlist(items);
            })
            .catch(() => undefined)
            .finally(() => {
              if (!cancelled) setWishlistLoading(false);
            });
        } else if (!cancelled) {
          setWishlistLoading(false);
        }
      })
      .catch((reason) => {
        if (cancelled) return;
        if (reason instanceof ApiClientError && reason.status === 401) {
          clearSession();
          router.replace("/login");
          return;
        }
        if (!sessionUser) {
          setLoadingError(
            reason instanceof Error
              ? reason.message
              : "We couldn’t load your account right now.",
          );
          toastError(reason, "We couldn’t load your account right now.");
        }
        setWishlistLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [router, adoptUser, clearSession, sessionReady, sessionUser]);

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    try {
      const updated = await updateProfile({ name, avatarUrl });
      setUser(updated);
      await adoptUser(updated).catch(() => undefined);
      setMessage("Profile updated successfully.");
      toastSuccess("Profile updated");
    } catch (reason) {
      const message =
        reason instanceof Error ? reason.message : "We couldn’t save your profile.";
      setError(message);
      toastError(reason, "We couldn’t save your profile.");
    }
  }

  async function signOut() {
    // Clear UI first so header admin links disappear immediately.
    clearSession();
    await logout().catch(() => undefined);
    router.replace("/");
  }

  async function resendEmail() {
    const email = displayUser?.email;
    if (!email) return;
    setMessage("");
    setError("");
    try {
      const result = await resendVerification(email);
      setMessage(result.message);
      toastInfo(result.message);
    } catch (reason) {
      const message =
        reason instanceof Error
          ? reason.message
          : "We couldn’t send the confirmation email.";
      setError(message);
      toastError(reason, "We couldn’t send the confirmation email.");
    }
  }

  async function savePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordMessage("");
    setPasswordError("");
    try {
      await changePassword(passwords);
      setPasswords({ currentPassword: "", newPassword: "" });
      setPasswordMessage(
        "Password updated. Please sign in again with your new password.",
      );
      toastSuccess(
        "Password updated",
        "Please sign in again with your new password.",
      );
    } catch (reason) {
      const message =
        reason instanceof Error
          ? reason.message
          : "We couldn’t change your password.";
      setPasswordError(message);
      toastError(reason, "We couldn’t change your password.");
    }
  }

  if (!sessionReady && !displayUser) {
    return (
      <>
        <PageHeader title="My Account" />
        <div className="px-6 pb-20 text-center sm:px-10 lg:px-16 xl:px-24 2xl:px-32">
          <p className="text-sm text-muted-foreground">Opening account…</p>
        </div>
      </>
    );
  }

  if (!displayUser) {
    return (
      <>
        <PageHeader title="My Account" />
        <div className="px-6 pb-20 text-center sm:px-10 lg:px-16 xl:px-24 2xl:px-32">
          <p className="text-sm text-red-600">
            {loadingError || "Redirecting to sign in…"}
          </p>
          {loadingError && (
            <Button
              className="mt-5"
              variant="outline"
              onClick={() => router.push("/login")}
            >
              Return to Sign In
            </Button>
          )}
        </div>
      </>
    );
  }

  // displayUser is guaranteed non-null below
  const accountUser = displayUser;

  if (!verified) {
    return (
      <>
        <PageHeader title="Confirm Your Account" />
        <div className="px-6 pb-20 sm:px-10 lg:px-16 xl:px-24 2xl:px-32">
          <Card className="mx-auto max-w-xl">
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-950/40">
                <ShieldAlert className="h-7 w-7 text-amber-700 dark:text-amber-400" />
              </div>
              <CardTitle className="font-display text-2xl">
                One more step
              </CardTitle>
              <CardDescription className="text-base leading-relaxed">
                Please confirm your email or phone number so you can save a wishlist,
                update your profile, and use your account fully.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 text-center">
              <div className="space-y-1.5 text-sm text-muted-foreground">
                {accountUser.email && <p>Email: {accountUser.email}</p>}
                {accountUser.phone && <p>Phone: {accountUser.phone}</p>}
                <p>
                  Email:{" "}
                  {accountUser.emailVerified ? "Confirmed" : "Not confirmed yet"}
                </p>
                <p>
                  Phone:{" "}
                  {accountUser.phoneVerified ? "Confirmed" : "Not confirmed yet"}
                </p>
              </div>

              {message && (
                <p className="text-sm text-emerald-600">{message}</p>
              )}
              {error && <p className="text-sm text-red-600">{error}</p>}

              <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
                {accountUser.email && !accountUser.emailVerified && (
                  <Button type="button" variant="brand" onClick={resendEmail}>
                    <MailCheck className="h-4 w-4" />
                    Resend confirmation email
                  </Button>
                )}
                {!accountUser.phoneVerified && config?.enableMobileAuth && (
                  <Button asChild variant="outline">
                    <Link href="/login">Confirm with phone OTP</Link>
                  </Button>
                )}
                <Button type="button" variant="outline" onClick={signOut}>
                  <LogOut className="h-4 w-4" />
                  Sign out
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="My Account"
        description="Manage your profile, wishlist, and security settings."
      />
      <div className="px-6 pb-20 sm:px-10 lg:px-16 xl:px-24 2xl:px-32">
        <div className="mx-auto flex max-w-5xl flex-col gap-8 lg:flex-row">
          <aside className="shrink-0 lg:w-56">
            <div className="mb-6 border border-border p-4">
              <div className="mb-4 flex items-center gap-4">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full bg-secondary">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <UserRound className="h-6 w-6 text-muted-foreground" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-medium">{accountUser.name ?? "Guest"}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {accountUser.email ?? accountUser.phone ?? "No contact linked"}
                  </p>
                </div>
              </div>
              <p className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                <BadgeCheck className="h-3.5 w-3.5" />
                Verified account
              </p>
            </div>
            <nav className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
              {accountTabs.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setLocalTab(id);
                    router.replace(`/account?tab=${id}`, { scroll: false });
                  }}
                  className={cn(
                    "flex items-center gap-2.5 px-4 py-2.5 text-left text-sm transition-colors",
                    tab === id
                      ? "bg-brand text-brand-foreground"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {label}
                  {id === "wishlist" && wishlist.length > 0 && (
                    <span className="ml-auto rounded-full bg-foreground/10 px-2 py-0.5 text-xs">
                      {wishlist.length}
                    </span>
                  )}
                </button>
              ))}
              {isAdmin && (
                <Link
                  href="/admin"
                  className="flex items-center gap-2.5 px-4 py-2.5 text-left text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <Shield className="h-4 w-4 shrink-0" />
                  Admin panel
                </Link>
              )}
            </nav>
            <Button
              type="button"
              variant="outline"
              className="mt-4 w-full"
              onClick={signOut}
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          </aside>

          <div className="min-w-0 flex-1">
            {tab === "profile" && (
              <Card>
                <CardHeader>
                  <CardTitle className="font-display text-xl">
                    Profile
                  </CardTitle>
                  <CardDescription>
                    Update your name and profile photo.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={saveProfile} className="space-y-5">
                    <div>
                      <label
                        htmlFor="name"
                        className="mb-2 block text-sm font-medium"
                      >
                        Name
                      </label>
                      <Input
                        id="name"
                        required
                        minLength={2}
                        autoComplete="name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                      />
                    </div>

                    <ImageUpload
                      folder="avatars"
                      value={avatarUrl ? [avatarUrl] : []}
                      onChange={(urls) => setAvatarUrl(urls[0] ?? null)}
                      maxFiles={1}
                      label="Profile photo"
                    />

                    <div className="space-y-1.5 text-sm text-muted-foreground">
                      <p>{accountUser.email ?? "No email linked"}</p>
                      <p>Phone: {accountUser.phone ?? "No phone linked"}</p>
                      {accountUser.linkedProviders &&
                        accountUser.linkedProviders.length > 0 && (
                          <p>Linked: {accountUser.linkedProviders.join(", ")}</p>
                        )}
                    </div>

                    {message && (
                      <p className="text-sm text-emerald-600">{message}</p>
                    )}
                    {error && (
                      <p className="text-sm text-red-600">{error}</p>
                    )}

                    <Button type="submit" variant="brand">
                      <Save className="h-4 w-4" />
                      Save Profile
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}

            {tab === "wishlist" && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 font-display text-xl">
                    <Heart className="h-5 w-5" />
                    My Wishlist
                  </CardTitle>
                  <CardDescription>
                    Products you have saved for later.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {wishlistLoading ? (
                    <p className="text-sm text-muted-foreground">
                      Loading wishlist...
                    </p>
                  ) : wishlist.length === 0 ? (
                    <div className="py-8 text-center">
                      <Heart className="mx-auto h-10 w-10 text-muted-foreground/40" />
                      <p className="mt-3 text-muted-foreground">
                        No saved products yet.
                      </p>
                      <Button asChild variant="brand" className="mt-4">
                        <Link href="/shop">
                          <ShoppingBag className="h-4 w-4" />
                          Browse Shop
                        </Link>
                      </Button>
                    </div>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {wishlist.map((item) => (
                        <div
                          key={item.id}
                          className="group flex gap-4 border border-border p-3 transition-shadow hover:shadow-soft"
                        >
                          <div className="relative h-28 w-24 shrink-0 overflow-hidden bg-secondary">
                            {item.product.images?.[0] ? (
                              <ProductImage
                                src={getProductPrimaryImage(item.product)}
                                alt={item.product.name}
                                fill
                                sizes="96px"
                                className="object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                                No image
                              </div>
                            )}
                          </div>
                          <div className="flex min-w-0 flex-1 flex-col">
                            <Link
                              href={`/products/${item.product.slug}`}
                              className="font-medium hover:text-brand"
                            >
                              {item.product.name}
                            </Link>
                            <p className="mt-1 text-sm text-muted-foreground">
                              {item.product.category}
                            </p>
                            <p className="mt-auto text-sm font-semibold">
                              {formatPrice(item.product.price)}
                            </p>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="mt-1 w-fit px-0 text-xs text-red-600 hover:text-red-700"
                              onClick={async () => {
                                try {
                                  await removeFromWishlist(item.product.slug);
                                  setWishlist((current) =>
                                    current.filter(
                                      (saved) => saved.id !== item.id,
                                    ),
                                  );
                                  toastSuccess("Removed from your wishlist");
                                } catch (reason) {
                                  toastError(
                                    reason,
                                    "We couldn’t remove that item.",
                                  );
                                }
                              }}
                            >
                              Remove
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {tab === "security" &&
              accountUser.email &&
              (!accountUser.linkedProviders ||
                accountUser.linkedProviders.length === 0) && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 font-display text-xl">
                      <KeyRound className="h-5 w-5" />
                      Change Password
                    </CardTitle>
                    <CardDescription>
                      Update your account password.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={savePassword} className="space-y-5">
                      <input
                        type="text"
                        name="username"
                        autoComplete="username"
                        value={accountUser.email ?? ""}
                        readOnly
                        tabIndex={-1}
                        className="sr-only"
                        aria-hidden="true"
                      />
                      <div>
                        <label
                          htmlFor="current-password"
                          className="mb-2 block text-sm font-medium"
                        >
                          Current password
                        </label>
                        <PasswordInput
                          id="current-password"
                          autoComplete="current-password"
                          required
                          value={passwords.currentPassword}
                          onChange={(event) =>
                            setPasswords({
                              ...passwords,
                              currentPassword: event.target.value,
                            })
                          }
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="new-password"
                          className="mb-2 block text-sm font-medium"
                        >
                          New password
                        </label>
                        <PasswordInput
                          id="new-password"
                          autoComplete="new-password"
                          required
                          minLength={8}
                          value={passwords.newPassword}
                          onChange={(event) =>
                            setPasswords({
                              ...passwords,
                              newPassword: event.target.value,
                            })
                          }
                        />
                      </div>
                      {passwordMessage && (
                        <p className="text-sm text-emerald-600">
                          {passwordMessage}
                        </p>
                      )}
                      {passwordError && (
                        <p className="text-sm text-red-600">
                          {passwordError}
                        </p>
                      )}
                      <Button type="submit" variant="brand">
                        Change Password
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              )}

            {tab === "security" &&
              accountUser.linkedProviders &&
              accountUser.linkedProviders.length > 0 && (
                <Card>
                  <CardContent className="py-8 text-center text-muted-foreground">
                    You signed in with {accountUser.linkedProviders.join(" / ")}. Please
                    update your password from that account instead.
                  </CardContent>
                </Card>
              )}
          </div>
        </div>
      </div>
    </>
  );
}
