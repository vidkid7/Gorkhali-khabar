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

export async function GET() {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error) return auth.error === "unauthorized" ? unauthorizedResponse() : forbiddenResponse();
  try {
    const teams = await prisma.team.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { home_matches: true, away_matches: true } } },
    });
    return NextResponse.json<ApiResponse>({ success: true, data: teams });
  } catch (error) {
    console.error("Teams list failed:", error);
    return NextResponse.json<ApiResponse>({ success: false, error: "टोलीहरू प्राप्त गर्दा त्रुटि भयो" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error) return auth.error === "unauthorized" ? unauthorizedResponse() : forbiddenResponse();
  try {
    const parsed = teamSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json<ApiResponse>({ success: false, error: parsed.error.issues[0].message }, { status: 400 });
    }
    const team = await prisma.team.create({
      data: { ...parsed.data, name_en: parsed.data.name_en || null, logo: parsed.data.logo || null },
    });
    await auditLog({ adminId: auth.session!.user.id, action: "CREATE", entity: "Team", entityId: team.id, newValue: team });
    return NextResponse.json<ApiResponse>({ success: true, data: team }, { status: 201 });
  } catch (error) {
    console.error("Team create failed:", error);
    return NextResponse.json<ApiResponse>({ success: false, error: "टोली सिर्जना गर्दा त्रुटि भयो" }, { status: 500 });
  }
}
