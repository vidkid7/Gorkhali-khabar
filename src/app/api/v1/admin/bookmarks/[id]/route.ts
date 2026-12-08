import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { forbiddenResponse, requireRole, unauthorizedResponse } from "@/lib/auth-helpers";
import type { ApiResponse } from "@/types";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(["ADMIN", "EDITOR"]);
  if (auth.error) return auth.error === "unauthorized" ? unauthorizedResponse() : forbiddenResponse();
  const { id } = await params;
  try {
    const bookmark = await prisma.bookmark.findUnique({ where: { id } });
    if (!bookmark) return NextResponse.json<ApiResponse>({ success: false, error: "बुकमार्क फेला परेन" }, { status: 404 });
    await prisma.bookmark.delete({ where: { id } });
    await auditLog({ adminId: auth.session!.user.id, action: "DELETE", entity: "Bookmark", entityId: id, oldValue: bookmark });
    return NextResponse.json<ApiResponse>({ success: true });
  } catch (error) {
    console.error("Admin bookmark delete failed:", error);
    return NextResponse.json<ApiResponse>({ success: false, error: "बुकमार्क हटाउँदा त्रुटि भयो" }, { status: 500 });
  }
}
