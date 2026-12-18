import { AdminPageRoleGuard } from "@/components/admin/AdminPageRoleGuard";

export default function BookmarksLayout({ children }: { children: React.ReactNode }) {
  return <AdminPageRoleGuard roles={["ADMIN", "EDITOR"]}>{children}</AdminPageRoleGuard>;
}
