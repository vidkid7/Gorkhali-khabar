import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, unauthorizedResponse, forbiddenResponse } from "@/lib/auth-helpers";
import { auditLog } from "@/lib/audit";
import { panchangSchema } from "@/lib/validations";
import type { ApiResponse } from "@/types";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireRole(["ADMIN", "EDITOR"]);
  if (auth.error) return auth.error === "unauthorized" ? unauthorizedResponse() : forbiddenResponse();
  const { id } = await params;

  try {
    const existing = await prisma.panchangData.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json<ApiResponse>({ success: false, error: "पञ्चाङ्ग फेला परेन" }, { status: 404 });
    }

    const parsed = panchangSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: parsed.error.issues.map((issue) => issue.message).join(", ") },
        { status: 400 },
      );
    }

    const { ad_date, ...fields } = parsed.data;
    const record = await prisma.panchangData.update({
      where: { id },
      data: { ...fields, ad_date: new Date(`${ad_date}T00:00:00.000Z`) },
    });
    await auditLog({
      adminId: auth.session!.user.id,
      action: "UPDATE",
      entity: "PanchangData",
      entityId: id,
      oldValue: existing,
      newValue: record,
    });
    return NextResponse.json<ApiResponse>({ success: true, data: record });
  } catch (error) {
    console.error("Admin panchang update failed:", error);
    return NextResponse.json<ApiResponse>({ success: false, error: "पञ्चाङ्ग अद्यावधिक गर्दा त्रुटि भयो" }, { status: 500 });
  }
}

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
