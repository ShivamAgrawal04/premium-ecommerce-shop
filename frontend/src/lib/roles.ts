export type AppRole = "user" | "admin" | "super_admin";

function normalizeRole(role?: string | null): string {
  return (role ?? "user").trim().toLowerCase();
}

/** Store staff (admin or super_admin) — can open /admin. */
export function isAdminUser(
  user: { role?: string | null } | null | undefined,
): boolean {
  const role = normalizeRole(user?.role);
  return role === "admin" || role === "super_admin";
}

export function isSuperAdminUser(
  user: { role?: string | null } | null | undefined,
): boolean {
  return normalizeRole(user?.role) === "super_admin";
}

export function isStaffUser(
  user: { role?: string | null } | null | undefined,
): boolean {
  return isAdminUser(user);
}
