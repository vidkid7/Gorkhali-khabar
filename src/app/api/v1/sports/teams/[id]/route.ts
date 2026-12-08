import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { forbiddenResponse, requireRole, unauthorizedResponse } from "@/lib/auth-helpers";
import type { ApiResponse } from "@/types";

const teamSchema = z.object({
  name: z.string().trim().min(1).max(120),
  name_en: z.string().trim().max(120).nullable().optional(),
  logo: z.string().trim().max(500).nullable().optional(),
});

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error) return auth.error === "unauthorized" ? unauthorizedResponse() : forbiddenResponse();
  const { id } = await params;
  try {
    const parsed = teamSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json<ApiResponse>({ success: false, error: parsed.error.issues[0].message }, { status: 400 });
    }
    const oldValue = await prisma.team.findUnique({ where: { id } });
    if (!oldValue) return NextResponse.json<ApiResponse>({ success: false, error: "टोली फेला परेन" }, { status: 404 });
    const team = await prisma.team.update({
      where: { id },
      data: { ...parsed.data, name_en: parsed.data.name_en || null, logo: parsed.data.logo || null },
    });
    await auditLog({ adminId: auth.session!.user.id, action: "UPDATE", entity: "Team", entityId: id, oldValue, newValue: team });
    return NextResponse.json<ApiResponse>({ success: true, data: team });
  } catch (error) {
    console.error("Team update failed:", error);
    return NextResponse.json<ApiResponse>({ success: false, error: "टोली अपडेट गर्दा त्रुटि भयो" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error) return auth.error === "unauthorized" ? unauthorizedResponse() : forbiddenResponse();
  const { id } = await params;
  try {
    const existing = await prisma.team.findUnique({
      where: { id },
      include: { _count: { select: { home_matches: true, away_matches: true } } },
    });
    if (!existing) return NextResponse.json<ApiResponse>({ success: false, error: "टोली फेला परेन" }, { status: 404 });
    if (existing._count.home_matches + existing._count.away_matches > 0) {
      return NextResponse.json<ApiResponse>({ success: false, error: "खेलमा प्रयोग भएको टोली हटाउन सकिँदैन" }, { status: 409 });
    }
    await prisma.team.delete({ where: { id } });
    await auditLog({ adminId: auth.session!.user.id, action: "DELETE", entity: "Team", entityId: id, oldValue: existing });
    return NextResponse.json<ApiResponse>({ success: true });
  } catch (error) {
    console.error("Team delete failed:", error);
    return NextResponse.json<ApiResponse>({ success: false, error: "टोली हटाउँदा त्रुटि भयो" }, { status: 500 });
  }
}
