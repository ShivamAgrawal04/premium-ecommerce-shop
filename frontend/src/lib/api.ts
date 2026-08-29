export interface User {
  id: string;
  email?: string | null;
  name?: string | null;
  phone?: string | null;
  avatarUrl?: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  role: string;
  linkedProviders?: string[];
  createdAt?: string | Date | null;
  updatedAt?: string | Date | null;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  errors?: Array<{ field?: string; message?: string }>;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const isDevelopment = process.env.NODE_ENV === "development";

if (!API_URL) {
  throw new Error(
    "NEXT_PUBLIC_API_URL is missing. Define it in the frontend environment before starting Next.js.",
  );
}

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly endpoint?: string,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

async function request<T>(
  path: string,
  options?: RequestInit,
  canRefresh?: boolean,
): Promise<T>;
async function request<T>(
  path: string,
  options: RequestInit,
  canRefresh: boolean,
  includeMessage: true,
): Promise<{ data: T; message: string }>;
async function request<T>(
  path: string,
  options: RequestInit = {},
  canRefresh = true,
  includeMessage = false,
): Promise<T | { data: T; message: string }> {
  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      credentials: "include",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });
  } catch {
    const developmentHint = isDevelopment
      ? ` Start the backend with "cd backend && npm run dev" and confirm PostgreSQL is running.`
      : " Please try again shortly.";
    throw new ApiClientError(
      `Cannot connect to the backend at ${API_URL}.${developmentHint}`,
      undefined,
      path,
    );
  }

  if (response.status === 401 && canRefresh && path !== "/auth/refresh") {
    try {
      await request<void>("/auth/refresh", { method: "POST" }, false);
      return includeMessage
        ? request<T>(path, options, false, true)
        : request<T>(path, options, false);
    } catch {
      // Let the original authentication error be returned below.
    }
  }

  let result: ApiResponse<T>;
  try {
    result = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new ApiClientError(
      isDevelopment
        ? `The backend returned an invalid response for ${path}. Check the backend terminal for errors.`
        : "The server returned an invalid response. Please try again.",
      response.status,
      path,
    );
  }

  if (!response.ok || !result.success) {
    const validationDetails = Array.isArray(result.errors)
      ? result.errors
          .map((item) => [item.field, item.message].filter(Boolean).join(": "))
          .filter(Boolean)
          .join("; ")
      : "";
    throw new ApiClientError(
      [
        result.message || `Request failed with status ${response.status}`,
        validationDetails,
      ]
        .filter(Boolean)
        .join(": "),
      response.status,
      path,
    );
  }

  return includeMessage
    ? { data: result.data as T, message: result.message }
    : (result.data as T);
}

export function getAuthConfig() {
  return request<{
    enableEmailAuth: boolean;
    enableMobileAuth: boolean;
    enableOAuthAuth: boolean;
    enableGoogleAuth: boolean;
    enableGithubAuth: boolean;
    requireEmailVerification: boolean;
    requireMobileVerification: boolean;
  }>("/auth/config");
}

export function register(input: {
  name: string;
  email: string;
  password: string;
}) {
  return request<{ user: User }>("/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function login(input: { email: string; password: string }) {
  return request<{ user: User }>("/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function refreshSession() {
  return request<void>("/auth/refresh", { method: "POST" });
}

export function logout() {
  return request<void>("/auth/logout", { method: "POST" });
}

export function forgotPassword(email: string) {
  return request<{ resetToken?: string }>("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function resetPassword(input: { token: string; newPassword: string }) {
  return request<void>("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function verifyEmail(token: string) {
  return request<{ user: User }>("/auth/verify-email", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
}

export function resendVerification(email: string) {
  return request<void>(
    "/auth/resend-verification",
    {
      method: "POST",
      body: JSON.stringify({ email }),
    },
    true,
    true,
  );
}

export function sendMobileOtp(phone: string) {
  return request<{ expiresIn: string }>("/auth/mobile/send-otp", {
    method: "POST",
    body: JSON.stringify({ phone }),
  }, true, true);
}

export function verifyMobileOtp(input: {
  phone: string;
  code: string;
  name?: string;
}) {
  return request<{ user: User }>("/auth/mobile/verify-otp", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function getOAuthUrl(provider: "google" | "github") {
  const result = await request<{ url: string }>(`/auth/${provider}`);
  return result.url;
}

export function exchangeOAuthCode(
  provider: "google" | "github",
  input: { code?: string; idToken?: string },
) {
  return request<{ user: User }>(`/auth/${provider}/token`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getSession() {
  return request<{ user: User | null }>("/auth/session", {}, false);
}

export function getCurrentUser() {
  return request<User>("/users/me");
}

export function updateProfile(input: {
  name?: string;
  avatarUrl?: string | null;
}) {
  return request<User>("/users/me", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function changePassword(input: {
  currentPassword: string;
  newPassword: string;
}) {
  return request<void>("/users/change-password", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export interface AdminProductColor {
  name: string;
  hex: string;
  images?: string[];
}

export interface AdminProduct {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  currency: string;
  published: boolean;
  category: string;
  collection: string;
  material: string;
  occasion: string;
  availability: "in-stock" | "limited" | "made-to-order";
  images: string[];
  sizes: string[];
  colors: AdminProductColor[];
  badge?: "NEW" | "LIMITED" | "BESTSELLER" | "SALE" | null;
  featured: boolean;
  newArrival: boolean;
  bestseller: boolean;
  createdAt: string;
}

export type AdminProductInput = {
  slug: string;
  name: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  currency?: string;
  category: string;
  collection: string;
  material: string;
  occasion: string;
  availability: "in-stock" | "limited" | "made-to-order";
  images: string[];
  sizes: string[];
  colors: AdminProductColor[];
  badge?: "NEW" | "LIMITED" | "BESTSELLER" | "SALE" | null;
  featured?: boolean;
  newArrival?: boolean;
  bestseller?: boolean;
  published?: boolean;
};

export interface AdminLead {
  id: string;
  type: "enquiry" | "appointment" | "contact";
  name: string;
  phone: string;
  email?: string | null;
  message?: string | null;
  status: "new" | "contacted" | "confirmed";
  createdAt: string;
}

export interface ModerationItem {
  id: string;
  name: string;
  body: string;
  approved: boolean;
  createdAt: string;
}

export interface ProductReview {
  id: string;
  name: string;
  rating: number;
  title?: string | null;
  body: string;
  images: string[];
  createdAt: string;
}

export function getProductReviews(slug: string) { return request<ProductReview[]>(`/content/products/${encodeURIComponent(slug)}/reviews`); }
export function submitProductReview(slug: string, input: { rating: number; title?: string; body: string; images?: string[] }) { return request<ProductReview>(`/content/products/${encodeURIComponent(slug)}/reviews`, { method: "POST", body: JSON.stringify(input) }); }
export function addToWishlist(slug: string) { return request<void>(`/content/wishlist/${encodeURIComponent(slug)}`, { method: "POST" }); }
export function removeFromWishlist(slug: string) { return request<void>(`/content/wishlist/${encodeURIComponent(slug)}`, { method: "DELETE" }); }
export interface WishlistItem { id: string; product: AdminProduct & { images: string[]; currency: string }; }
export function getWishlist() { return request<WishlistItem[]>("/content/wishlist"); }

export type CreateLeadInput = {
  type: "enquiry" | "appointment" | "contact";
  name: string;
  phone: string;
  email?: string;
  occasion?: string;
  date?: string;
  time?: string;
  service?: string;
  lookingFor?: string;
  message?: string;
};

export function createLead(input: CreateLeadInput) {
  return request<AdminLead>("/content/leads", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getAdminProducts() { return request<AdminProduct[]>("/admin/products"); }
export function createAdminProduct(input: AdminProductInput) { return request<AdminProduct>("/admin/products", { method: "POST", body: JSON.stringify(input) }); }
export function deleteAdminProduct(id: string) { return request<void>(`/admin/products/${id}`, { method: "DELETE" }); }
export function updateAdminProduct(id: string, input: Partial<AdminProductInput>) {
  return request<AdminProduct>(`/admin/products/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}
export function getAdminLeads() { return request<AdminLead[]>("/admin/leads"); }
export function getAdminReviews() { return request<ModerationItem[]>("/admin/reviews"); }
export function updateAdminLead(id: string, status: AdminLead["status"]) { return request<AdminLead>(`/admin/leads/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }); }
export function updateReviewModeration(id: string, approved: boolean) { return request<ModerationItem>(`/admin/reviews/${id}`, { method: "PATCH", body: JSON.stringify({ approved }) }); }

export interface AdminCollection {
  id: string;
  slug: string;
  name: string;
  description: string;
  tagline: string;
  heroImage: string;
  image: string;
  sortOrder: number;
  published: boolean;
}

export type AdminCollectionInput = {
  slug: string;
  name: string;
  description: string;
  tagline: string;
  heroImage: string;
  image: string;
  sortOrder?: number;
  published?: boolean;
};

export interface AdminOffer {
  id: string;
  title: string;
  description: string;
  discount: string;
  collection?: string | null;
  code?: string | null;
  validUntil: string;
  expiresAt?: string | null;
  terms?: string;
  sortOrder: number;
  published: boolean;
}

export type AdminOfferInput = {
  title: string;
  description: string;
  discount: string;
  collection?: string | null;
  code?: string | null;
  validUntil?: string;
  expiresAt?: string | null;
  terms?: string;
  sortOrder?: number;
  published?: boolean;
};

export function getAdminCollections() {
  return request<AdminCollection[]>("/admin/collections");
}
export function createAdminCollection(input: AdminCollectionInput) {
  return request<AdminCollection>("/admin/collections", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
export function updateAdminCollection(id: string, input: Partial<AdminCollectionInput>) {
  return request<AdminCollection>(`/admin/collections/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}
export function deleteAdminCollection(id: string) {
  return request<void>(`/admin/collections/${id}`, { method: "DELETE" });
}

export function getAdminOffers() {
  return request<AdminOffer[]>("/admin/offers");
}
export function createAdminOffer(input: AdminOfferInput) {
  return request<AdminOffer>("/admin/offers", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
export function updateAdminOffer(id: string, input: Partial<AdminOfferInput>) {
  return request<AdminOffer>(`/admin/offers/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}
export function deleteAdminOffer(id: string) {
  return request<void>(`/admin/offers/${id}`, { method: "DELETE" });
}

export interface AdminCategory {
  id: string;
  name: string;
  sortOrder: number;
  published: boolean;
}

export type AdminCategoryInput = {
  name: string;
  sortOrder?: number;
  published?: boolean;
};

export function getAdminCategories() {
  return request<AdminCategory[]>("/admin/categories");
}
export function createAdminCategory(input: AdminCategoryInput) {
  return request<AdminCategory>("/admin/categories", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
export function updateAdminCategory(id: string, input: Partial<AdminCategoryInput>) {
  return request<AdminCategory>(`/admin/categories/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}
export function deleteAdminCategory(id: string) {
  return request<void>(`/admin/categories/${id}`, { method: "DELETE" });
}

export interface SiteSettings {
  id: string;
  tagline: string;
  description: string;
  aboutHeadline: string;
  aboutIntro: string;
  aboutStoryTitle: string;
  aboutStory: string;
  address: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  hoursWeekdays: string;
  hoursWeekends: string;
  updatedAt?: string;
}

export type SiteSettingsInput = Partial<
  Omit<SiteSettings, "id" | "updatedAt">
>;

export function getAdminSiteSettings() {
  return request<SiteSettings>("/admin/site-settings");
}
export function updateAdminSiteSettings(input: SiteSettingsInput) {
  return request<SiteSettings>("/admin/site-settings", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export interface UploadResult {
  url: string;
  key: string;
}

interface PresignResult {
  uploadUrl: string;
  publicUrl: string;
  key: string;
}

/** Upload directly to Supabase/S3/R2 — file never passes through our backend. */
export async function uploadImage(
  file: File,
  folder: "products" | "collections" | "reviews" | "avatars",
): Promise<UploadResult> {
  const presign = await request<PresignResult>("/upload/sign", {
    method: "POST",
    body: JSON.stringify({
      folder,
      contentType: file.type,
      fileSize: file.size,
    }),
  });

  let uploadResponse: Response;
  try {
    uploadResponse = await fetch(presign.uploadUrl, {
      method: "PUT",
      body: file,
      headers: { "Content-Type": file.type },
    });
  } catch {
    throw new ApiClientError(
      "Direct upload to storage failed. Check Supabase bucket CORS and storage settings.",
      undefined,
      "/upload/sign",
    );
  }

  if (!uploadResponse.ok) {
    throw new ApiClientError(
      `Storage rejected the upload (HTTP ${uploadResponse.status}). Verify STORAGE_PUBLIC_URL and bucket name in backend .env.`,
      uploadResponse.status,
      presign.uploadUrl,
    );
  }

  return { url: presign.publicUrl, key: presign.key };
}

export function deleteUploadedImage(url: string) {
  return request<void>("/upload/delete", {
    method: "POST",
    body: JSON.stringify({ url }),
  });
}

export type StaffManagedRole = "admin" | "user";

export function getAdminUsers() {
  return request<User[]>("/admin/users");
}

export function createAdminUser(input: {
  name: string;
  email: string;
  password: string;
  phone?: string | null;
  role: StaffManagedRole;
}) {
  return request<User>("/admin/users", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateAdminUser(
  id: string,
  input: {
    name?: string;
    email?: string | null;
    phone?: string | null;
    avatarUrl?: string | null;
    role?: StaffManagedRole;
    emailVerified?: boolean;
    phoneVerified?: boolean;
    password?: string;
  },
) {
  return request<User>(`/admin/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export interface AdminBill {
  id: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  amount: number;
  currency: string;
  description: string;
  itemsJson: string;
  notes: string;
  status: string;
  whatsappUrl: string | null;
  pdfUrl: string | null;
  createdBy: string | null;
  sentAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export function getAdminBills() {
  return request<AdminBill[]>("/admin/bills");
}

export function createAdminBill(input: {
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  amount: number;
  description?: string;
  items?: Array<{ label: string; amount: number }>;
  notes?: string;
}) {
  return request<AdminBill>("/admin/bills", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function sendAdminBill(id: string) {
  return request<{
    bill: AdminBill;
    whatsappUrl: string;
    pdfUrl: string | null;
    message: string;
    smsHint: string;
  }>(`/admin/bills/${id}/send`, { method: "POST" });
}

export function deleteAdminBill(id: string) {
  return request<void>(`/admin/bills/${id}`, { method: "DELETE" });
}
