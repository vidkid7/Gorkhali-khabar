import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole, unauthorizedResponse, forbiddenResponse } from "@/lib/auth-helpers";
import { auditLog } from "@/lib/audit";
import type { ApiResponse } from "@/types";

const tournamentCreateSchema = z.object({
  name: z.string().trim().min(1).max(255),
  name_en: z.string().trim().max(255).nullable().optional(),
  slug: z.string().trim().min(1).max(255).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  sport_type: z.string().trim().min(1).max(80),
  start_date: z.string().datetime().nullable().optional(),
  end_date: z.string().datetime().nullable().optional(),
  is_active: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const active = searchParams.get("active");

    const where: Record<string, unknown> = {};
    if (active === "true") where.is_active = true;
    if (active === "false") where.is_active = false;

    const tournaments = await prisma.tournament.findMany({
      where,
      orderBy: { created_at: "desc" },
      include: {
        _count: { select: { matches: true } },
      },
    });

    return NextResponse.json<ApiResponse>({ success: true, data: tournaments });
  } catch (error) {
    console.error("Tournaments GET error:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "टुर्नामेन्टहरू प्राप्त गर्दा त्रुटि भयो" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { error, session } = await requireRole(["ADMIN"]);
    if (error === "unauthorized") return unauthorizedResponse();
    if (error === "forbidden") return forbiddenResponse();

    const parsed = tournamentCreateSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }
    const { name, name_en, slug, sport_type, start_date, end_date, is_active } = parsed.data;
    if (start_date && end_date && new Date(end_date) < new Date(start_date)) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "समाप्ति मिति सुरु मितिभन्दा अगाडि हुन सक्दैन" },
        { status: 400 }
      );
    }

    const existing = await prisma.tournament.findUnique({ where: { slug } });
    if (existing) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "यो स्लग पहिले नै प्रयोग भइसकेको छ" },
        { status: 409 }
      );
    }

    const tournament = await prisma.tournament.create({
      data: {
        name,
        name_en: name_en || null,
        slug,
        sport_type,
        start_date: start_date ? new Date(start_date) : null,
        end_date: end_date ? new Date(end_date) : null,
        ...(is_active !== undefined ? { is_active } : {}),
      },
    });

    await auditLog({
      adminId: session!.user.id,
      action: "CREATE",
      entity: "Tournament",
      entityId: tournament.id,
      newValue: { name: tournament.name, slug: tournament.slug },
    });

    return NextResponse.json<ApiResponse>(
      { success: true, data: tournament },
      { status: 201 }
    );
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "यो स्लग पहिले नै प्रयोग भइसकेको छ" },
        { status: 409 }
      );
    }
    console.error("Tournament POST error:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "टुर्नामेन्ट सिर्जना गर्दा त्रुटि भयो" },
      { status: 500 }
    );
  }
}
