import { AdminPageRoleGuard } from "@/components/admin/AdminPageRoleGuard";

export default function AdsLayout({ children }: { children: React.ReactNode }) {
  return <AdminPageRoleGuard roles={["ADMIN"]}>{children}</AdminPageRoleGuard>;
}
