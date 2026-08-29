"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Globe, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { PageHeader } from "@/components/layout/page-header";
import {
  getAuthConfig,
  getOAuthUrl,
  register,
  sendMobileOtp,
  verifyMobileOtp,
  type User,
} from "@/lib/api";
import {
  validateOtp,
  validatePhone,
  validateRegistration,
} from "@/lib/validation";
import { toastError, toastInfo, toastSuccess } from "@/lib/toast";
import { GuestOnly } from "@/components/auth/guest-only";
import { useSession } from "@/components/providers/session-provider";
import { isAdminUser } from "@/lib/roles";

export default function RegisterPage() {
  return (
    <GuestOnly>
      <RegisterPageContent />
    </GuestOnly>
  );
}

function RegisterPageContent() {
  const router = useRouter();
  const { adoptUser } = useSession();
  const [form, setForm] = React.useState({ name: "", email: "", password: "" });
  const [error, setError] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>(
    {},
  );
  const [submitting, setSubmitting] = React.useState(false);
  const [mode, setMode] = React.useState<"email" | "phone">("email");
  const [phone, setPhone] = React.useState("");
  const [code, setCode] = React.useState("");
  const [otpSent, setOtpSent] = React.useState(false);
  const [config, setConfig] = React.useState<Awaited<
    ReturnType<typeof getAuthConfig>
  > | null>(null);

  React.useEffect(() => {
    getAuthConfig()
      .then(setConfig)
      .catch((reason) => {
        const message =
          reason instanceof Error
            ? reason.message
            : "We couldn’t load sign-up options right now.";
        setError(message);
        toastError(reason, message);
      });
  }, []);

  async function finishSignUp(user: User) {
    await adoptUser(user);
    toastSuccess("Account created successfully");
    router.replace(isAdminUser(user) ? "/admin" : "/account");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const registrationValidation = validateRegistration(form);
    const phoneError = validatePhone(phone);
    const otpError = otpSent ? validateOtp(code) : "";
    const validation =
      mode === "email"
        ? registrationValidation
        : { valid: !phoneError && !otpError, errors: {} };
    if (!validation.valid) {
      setFieldErrors(mode === "email" ? validation.errors : {});
      setError(mode === "phone" ? phoneError || otpError : "");
      return;
    }
    setSubmitting(true);
    setError("");
    setFieldErrors({});
    try {
      if (mode === "phone") {
        if (!otpSent) {
          const result = await sendMobileOtp(phone.trim());
          setOtpSent(true);
          setError(result.message);
          toastInfo(result.message);
        } else {
          const { user } = await verifyMobileOtp({
            phone: phone.trim(),
            code: code.trim(),
            name: form.name.trim() || undefined,
          });
          await finishSignUp(user);
        }
      } else {
        const { user } = await register(form);
        await finishSignUp(user);
      }
    } catch (reason) {
      const message =
        reason instanceof Error
          ? reason.message
          : "We couldn’t create your account. Please try again.";
      setError(message);
      toastError(
        reason,
        "We couldn’t create your account. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Create Account"
        description="Save your details for a smoother shopping experience."
      />
      <div className="w-full px-6 pb-20 sm:px-10 lg:px-16 xl:px-24 2xl:px-32">
        <form
          onSubmit={handleSubmit}
          className="mx-auto w-full max-w-xl space-y-5"
        >
          {config?.enableEmailAuth && config?.enableMobileAuth && (
            <div className="flex gap-2 border-b border-border pb-3">
              <Button
                type="button"
                variant={mode === "email" ? "brand" : "outline"}
                onClick={() => {
                  setMode("email");
                  setError("");
                }}
              >
                Email
              </Button>
              <Button
                type="button"
                variant={mode === "phone" ? "brand" : "outline"}
                onClick={() => {
                  setMode("phone");
                  setError("");
                }}
              >
                Phone
              </Button>
            </div>
          )}
          {mode === "email" && config?.enableEmailAuth && (
            <>
              <input
                type="text"
                name="username"
                autoComplete="username"
                value={form.email}
                readOnly
                tabIndex={-1}
                className="sr-only"
                aria-hidden="true"
              />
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
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                />
                {fieldErrors.name && (
                  <p className="mt-1 text-sm text-red-600">
                    {fieldErrors.name}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium"
                >
                  Email
                </label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={form.email}
                  onChange={(event) =>
                    setForm({ ...form, email: event.target.value })
                  }
                />
                {fieldErrors.email && (
                  <p className="mt-1 text-sm text-red-600">
                    {fieldErrors.email}
                  </p>
                )}
              </div>
            </>
          )}
          {mode === "phone" && config?.enableMobileAuth && (
            <>
              <div>
                <label
                  htmlFor="phone"
                  className="mb-2 block text-sm font-medium"
                >
                  Phone number
                </label>
                <Input
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+919876543210"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                />
                {otpSent && (
                  <>
                    <label
                      htmlFor="code"
                      className="mb-2 mt-4 block text-sm font-medium"
                    >
                      Verification code
                    </label>
                    <Input
                      id="code"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      placeholder="123456"
                      value={code}
                      onChange={(event) =>
                        setCode(event.target.value.replace(/\D/g, ""))
                      }
                    />
                  </>
                )}
              </div>
              <div>
                <label
                  htmlFor="phone-name"
                  className="mb-2 block text-sm font-medium"
                >
                  Name (optional)
                </label>
                <Input
                  id="phone-name"
                  autoComplete="name"
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                />
              </div>
            </>
          )}
          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-medium"
            >
              Password
            </label>
            <PasswordInput
              id="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={form.password}
              onChange={(event) =>
                setForm({ ...form, password: event.target.value })
              }
            />
            {fieldErrors.password && (
              <p className="mt-1 text-sm text-red-600">
                {fieldErrors.password}
              </p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              Use at least 8 characters with uppercase, lowercase, and a number.
            </p>
          </div>
          {error && (
            <p className="whitespace-pre-line text-sm text-red-600">{error}</p>
          )}
          <Button
            type="submit"
            variant="brand"
            disabled={
              submitting ||
              !config ||
              (mode === "email" && !config.enableEmailAuth) ||
              (mode === "phone" && !config.enableMobileAuth)
            }
          >
            <UserPlus className="h-4 w-4" />
            {submitting
              ? "Please wait..."
              : mode === "phone" && !otpSent
                ? "Send OTP"
                : "Create Account"}
          </Button>
          {(config?.enableGoogleAuth || config?.enableGithubAuth) && (
            <div className="flex flex-wrap gap-3">
              {config.enableGoogleAuth && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={async () => {
                    const url = await getOAuthUrl("google");
                    window.location.assign(url);
                  }}
                >
                  <Globe className="h-4 w-4" />
                  Google
                </Button>
              )}
              {config.enableGithubAuth && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={async () => {
                    const url = await getOAuthUrl("github");
                    window.location.assign(url);
                  }}
                >
                  <Globe className="h-4 w-4" />
                  GitHub
                </Button>
              )}
            </div>
          )}
          <p className="text-sm text-muted-foreground">
            Already registered?{" "}
            <Link href="/login" className="text-brand hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </>
  );
}
