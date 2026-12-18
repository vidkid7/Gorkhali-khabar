import { AdminPageRoleGuard } from "@/components/admin/AdminPageRoleGuard";

export default function SportsLayout({ children }: { children: React.ReactNode }) {
  return <AdminPageRoleGuard roles={["ADMIN"]}>{children}</AdminPageRoleGuard>;
}
