import { toast as sonnerToast } from "sonner";
import { ApiClientError } from "@/lib/api";
import { logger } from "@/lib/logger";

function friendlyMessage(error: ApiClientError, fallback: string): string {
  const message = error.message.toLowerCase();

  if (error.status === 401) {
    return "Please sign in to continue.";
  }
  if (error.status === 403) {
    return "You don’t have access to do that yet.";
  }
  if (error.status === 404) {
    return "We couldn’t find what you’re looking for.";
  }
  if (error.status === 429) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  if (error.status && error.status >= 500) {
    return "Something went wrong on our side. Please try again in a moment.";
  }
  if (message.includes("connect") || message.includes("network")) {
    return "We couldn’t connect right now. Check your internet and try again.";
  }
  if (
    message.includes("customerphone") ||
    message.includes("customer phone") ||
    (message.includes("phone") && message.includes("too small"))
  ) {
    return "Enter a valid phone with country code (e.g. 919876543210).";
  }
  if (message.includes("validation") || message.includes("invalid")) {
    // Prefer the API’s field detail when it’s short and readable
    if (error.message.length < 160 && !message.includes("/admin")) {
      return error.message.replace(/^validation failed:\s*/i, "");
    }
    return "Please check your details and try again.";
  }
  if (message.includes("verified") || message.includes("verification")) {
    return "Please verify your account to continue.";
  }

  if (
    error.message &&
    error.message.length < 120 &&
    !message.includes("http") &&
    !message.includes("/auth") &&
    !message.includes("/users") &&
    !message.includes("/content") &&
    !message.includes("storage") &&
    !message.includes("backend") &&
    !message.includes(".env")
  ) {
    return error.message;
  }

  return fallback;
}

export function toastSuccess(message: string, description?: string) {
  sonnerToast.success(message, { description });
}

export function toastInfo(message: string, description?: string) {
  sonnerToast.info(message, { description });
}

export function toastWarning(message: string, description?: string) {
  sonnerToast.warning(message, { description });
}

export function toastError(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
) {
  if (error instanceof ApiClientError) {
    logger.warn("API request failed", {
      status: error.status,
      endpoint: error.endpoint,
      message: error.message,
    });
    sonnerToast.error(friendlyMessage(error, fallback), { duration: 5000 });
    return;
  }

  if (error instanceof Error) {
    logger.error("Unexpected error", {
      name: error.name,
      message: error.message,
    });
    sonnerToast.error(
      error.message.length > 0 && error.message.length < 120
        ? error.message
        : fallback,
      { duration: 5000 },
    );
    return;
  }

  logger.error("Unknown error", error);
  sonnerToast.error(fallback);
}

export function toastLoading(message: string) {
  return sonnerToast.loading(message);
}

export function dismissToast(id: string | number) {
  sonnerToast.dismiss(id);
}
