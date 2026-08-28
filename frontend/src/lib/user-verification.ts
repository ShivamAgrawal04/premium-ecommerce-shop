import type { User } from "@/lib/api";

export function isVerifiedUser(user: User): boolean {
  return user.emailVerified || user.phoneVerified;
}
