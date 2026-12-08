import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, unauthorizedResponse, forbiddenResponse } from "@/lib/auth-helpers";
import { auditLog } from "@/lib/audit";
import type { ApiResponse } from "@/types";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireRole(["ADMIN", "EDITOR"]);
  if (auth.error) return auth.error === "unauthorized" ? unauthorizedResponse() : forbiddenResponse();
  const { id } = await params;
  try {
    await prisma.panchangData.delete({ where: { id } });
    await auditLog({ adminId: auth.session!.user.id, action: "DELETE", entity: "PanchangData", entityId: id });
    return NextResponse.json<ApiResponse>({ success: true });
  } catch (error) {
    console.error("Admin panchang delete failed:", error);
    return NextResponse.json<ApiResponse>({ success: false, error: "पञ्चाङ्ग हटाउँदा त्रुटि भयो" }, { status: 500 });
  }
}
