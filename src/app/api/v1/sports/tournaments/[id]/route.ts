import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { forbiddenResponse, requireRole, unauthorizedResponse } from "@/lib/auth-helpers";
import type { ApiResponse } from "@/types";

const tournamentSchema = z.object({
  name: z.string().trim().min(1).max(255).optional(),
  name_en: z.string().trim().max(255).nullable().optional(),
  slug: z.string().trim().min(1).max(255).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
  sport_type: z.string().trim().min(1).max(80).optional(),
  is_active: z.boolean().optional(),
  start_date: z.string().datetime().nullable().optional(),
  end_date: z.string().datetime().nullable().optional(),
}).refine((value) => Object.keys(value).length > 0, "At least one field is required");

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, { params }: RouteContext) {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error) return auth.error === "unauthorized" ? unauthorizedResponse() : forbiddenResponse();
  const { id } = await params;

  try {
    const parsed = tournamentSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json<ApiResponse>({ success: false, error: parsed.error.issues[0].message }, { status: 400 });
    }

    const existing = await prisma.tournament.findUnique({ where: { id } });
    if (!existing) return NextResponse.json<ApiResponse>({ success: false, error: "टुर्नामेन्ट फेला परेन" }, { status: 404 });

    const body = parsed.data;
    const start = body.start_date === undefined ? existing.start_date : body.start_date ? new Date(body.start_date) : null;
    const end = body.end_date === undefined ? existing.end_date : body.end_date ? new Date(body.end_date) : null;
    if (start && end && end < start) {
      return NextResponse.json<ApiResponse>({ success: false, error: "समाप्ति मिति सुरु मितिभन्दा अगाडि हुन सक्दैन" }, { status: 400 });
    }

    const updated = await prisma.tournament.update({
      where: { id },
      data: {
        ...body,
        ...(body.name_en !== undefined ? { name_en: body.name_en || null } : {}),
        ...(body.start_date !== undefined ? { start_date: start } : {}),
        ...(body.end_date !== undefined ? { end_date: end } : {}),
      },
    });
    await auditLog({ adminId: auth.session!.user.id, action: "UPDATE", entity: "Tournament", entityId: id, oldValue: existing, newValue: updated });
    return NextResponse.json<ApiResponse>({ success: true, data: updated });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json<ApiResponse>({ success: false, error: "यो स्लग पहिले नै प्रयोग भइसकेको छ" }, { status: 409 });
    }
    console.error("Tournament update failed:", error);
    return NextResponse.json<ApiResponse>({ success: false, error: "टुर्नामेन्ट अद्यावधिक गर्दा त्रुटि भयो" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error) return auth.error === "unauthorized" ? unauthorizedResponse() : forbiddenResponse();
  const { id } = await params;

  try {
    const existing = await prisma.tournament.findUnique({
      where: { id },
      include: { _count: { select: { matches: true } } },
    });
    if (!existing) return NextResponse.json<ApiResponse>({ success: false, error: "टुर्नामेन्ट फेला परेन" }, { status: 404 });
    if (existing._count.matches > 0) {
      return NextResponse.json<ApiResponse>({ success: false, error: "खेलहरू भएको टुर्नामेन्ट हटाउन मिल्दैन" }, { status: 409 });
    }
    await prisma.tournament.delete({ where: { id } });
    await auditLog({ adminId: auth.session!.user.id, action: "DELETE", entity: "Tournament", entityId: id, oldValue: existing });
    return NextResponse.json<ApiResponse>({ success: true });
  } catch (error) {
    console.error("Tournament delete failed:", error);
    return NextResponse.json<ApiResponse>({ success: false, error: "टुर्नामेन्ट हटाउँदा त्रुटि भयो" }, { status: 500 });
  }
}
