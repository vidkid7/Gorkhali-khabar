import type { ReactNode } from "react";
import { requirePageRole } from "@/lib/auth-helpers";
import type { UserRole } from "@/lib/auth-types";

export async function AdminPageRoleGuard({
  roles,
  children,
}: {
  roles: UserRole[];
  children: ReactNode;
}) {
  await requirePageRole(roles);
  return children;
}
