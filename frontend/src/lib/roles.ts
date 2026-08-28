/** True when the user has the admin role (case-insensitive). */
export function isAdminUser(
  user: { role?: string | null } | null | undefined,
): boolean {
  return user?.role?.trim().toLowerCase() === "admin";
}
