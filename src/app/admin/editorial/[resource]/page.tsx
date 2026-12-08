import { notFound } from "next/navigation";
import { redirect } from "next/navigation";
import { EditorialResourceManager } from "@/components/admin/EditorialResourceManager";
import { requireRole } from "@/lib/auth-helpers";

const resources = new Set(["pages", "menus", "homepage-sections", "live-blogs", "web-stories"]);
const titles: Record<string, string> = {
  pages: "Content Pages",
  menus: "Navigation Menus",
  "homepage-sections": "Homepage Sections",
  "live-blogs": "Live Blogs",
  "web-stories": "Web Stories",
};

export const dynamic = "force-dynamic";

export default async function EditorialAdminPage({
  params,
}: {
  params: Promise<{ resource: string }>;
}) {
  const { resource } = await params;
  if (!resources.has(resource)) notFound();
  const { error } = await requireRole(resource === "web-stories" ? ["ADMIN", "EDITOR"] : ["ADMIN"]);
  if (error === "unauthorized") redirect("/auth/login");
  if (error === "forbidden") redirect("/");
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{titles[resource]}</h1>
      <EditorialResourceManager resource={resource as "pages" | "menus" | "homepage-sections" | "live-blogs" | "web-stories"} />
    </div>
  );
}
