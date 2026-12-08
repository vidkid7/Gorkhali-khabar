import { PanchangManager } from "@/components/admin/PanchangManager";
import { requirePageRole } from "@/lib/auth-helpers";

export const dynamic = "force-dynamic";

export default async function PanchangAdminPage() {
  await requirePageRole(["ADMIN", "EDITOR"]);
  return <div className="space-y-5"><h1 className="text-2xl font-bold">Panchang Management</h1><PanchangManager /></div>;
}
