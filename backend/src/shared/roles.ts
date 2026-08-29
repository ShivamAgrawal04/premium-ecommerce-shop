export const ROLES = {
  USER: 'user',
  ADMIN: 'admin',
  SUPER_ADMIN: 'super_admin',
} as const;

export type AppRole = (typeof ROLES)[keyof typeof ROLES];

export function normalizeRole(role?: string | null): string {
  return (role ?? ROLES.USER).trim().toLowerCase();
}

/** Store staff: admin or super_admin */
export function isStaffRole(role?: string | null): boolean {
  const r = normalizeRole(role);
  return r === ROLES.ADMIN || r === ROLES.SUPER_ADMIN;
}

export function isSuperAdminRole(role?: string | null): boolean {
  return normalizeRole(role) === ROLES.SUPER_ADMIN;
}

export function isAdminRole(role?: string | null): boolean {
  return normalizeRole(role) === ROLES.ADMIN;
}
