import { TeamManager } from "@/components/admin/TeamManager";
import { requireRole } from "@/lib/auth-helpers";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function TeamsAdminPage() {
  const { error } = await requireRole(["ADMIN"]);
  if (error === "unauthorized") redirect("/auth/login");
  if (error === "forbidden") redirect("/");
  return <div className="space-y-5"><h1 className="text-2xl font-bold">Sports Teams</h1><TeamManager /></div>;
}
