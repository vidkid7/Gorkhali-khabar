import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole, unauthorizedResponse, forbiddenResponse } from "@/lib/auth-helpers";
import { auditLog } from "@/lib/audit";
import type { ApiResponse } from "@/types";
import type { MatchStatus } from "@/lib/domain-types";

const VALID_STATUSES: MatchStatus[] = ["UPCOMING", "LIVE", "COMPLETED", "CANCELLED"];
const matchUpdateSchema = z.object({
  home_score: z.number().int().min(0).max(999).nullable().optional(),
  away_score: z.number().int().min(0).max(999).nullable().optional(),
  status: z.enum(VALID_STATUSES as [MatchStatus, ...MatchStatus[]]).optional(),
  venue: z.string().trim().max(255).nullable().optional(),
  match_date: z.string().datetime().optional(),
}).refine((value) => Object.keys(value).length > 0, "At least one field is required");

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error, session } = await requireRole(["ADMIN"]);
    if (error === "unauthorized") return unauthorizedResponse();
    if (error === "forbidden") return forbiddenResponse();

    const { id } = await params;

    const existing = await prisma.match.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "खेल फेला परेन" },
        { status: 404 }
      );
    }

    const parsed = matchUpdateSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: parsed.error.issues[0].message },
        { status: 400 },
      );
    }
    const body = parsed.data;
    const updateData = {
      ...body,
      ...(body.match_date ? { match_date: new Date(body.match_date) } : {}),
      ...(body.venue !== undefined ? { venue: body.venue || null } : {}),
    };

    const match = await prisma.match.update({
      where: { id },
      data: updateData,
      include: {
        tournament: { select: { id: true, name: true, slug: true } },
        home_team: { select: { id: true, name: true, logo: true } },
        away_team: { select: { id: true, name: true, logo: true } },
      },
    });

    await auditLog({
      adminId: session!.user.id,
      action: "UPDATE",
      entity: "Match",
      entityId: match.id,
      oldValue: { home_score: existing.home_score, away_score: existing.away_score, status: existing.status },
      newValue: { home_score: match.home_score, away_score: match.away_score, status: match.status },
    });

    return NextResponse.json<ApiResponse>({ success: true, data: match });
  } catch (error) {
    console.error("Match PUT error:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "खेल अपडेट गर्दा त्रुटि भयो" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { error, session } = await requireRole(["ADMIN"]);
  if (error === "unauthorized") return unauthorizedResponse();
  if (error === "forbidden") return forbiddenResponse();

  const { id } = await params;
  try {
    const existing = await prisma.match.findUnique({
      where: { id },
      include: {
        tournament: { select: { id: true, name: true } },
        home_team: { select: { id: true, name: true } },
        away_team: { select: { id: true, name: true } },
      },
    });
    if (!existing) {
      return NextResponse.json<ApiResponse>({ success: false, error: "खेल फेला परेन" }, { status: 404 });
    }
    await prisma.match.delete({ where: { id } });
    await auditLog({ adminId: session!.user.id, action: "DELETE", entity: "Match", entityId: id, oldValue: existing });
    return NextResponse.json<ApiResponse>({ success: true });
  } catch (error) {
    console.error("Match delete failed:", error);
    return NextResponse.json<ApiResponse>({ success: false, error: "खेल हटाउँदा त्रुटि भयो" }, { status: 500 });
  }
}
