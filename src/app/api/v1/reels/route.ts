import { revalidateTag } from "next/cache";
import { isEditorialUrl } from "@/lib/editor-media";
import { NextRequest, NextResponse } from "next/server";
import { readPagination } from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import { requireRole, unauthorizedResponse, forbiddenResponse } from "@/lib/auth-helpers";
import { auditLog } from "@/lib/audit";
import { publicReelWhere } from "@/lib/public-media";
import type { ApiResponse, PaginatedResponse } from "@/types";
import type { Reel } from "@prisma/client";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const { page, pageSize, skip } = readPagination(searchParams, 20);
    const includeInactive = searchParams.get("includeInactive") === "true";

    let canManage = false;
    if (includeInactive) {
      const roleCheck = await requireRole(["ADMIN", "EDITOR"]);
      canManage = !roleCheck.error;
    }

    const where = includeInactive && canManage ? {} : publicReelWhere;

    const [reels, total] = await Promise.all([
      prisma.reel.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: [{ created_at: "desc" }, { id: "desc" }],
      }),
      prisma.reel.count({ where }),
    ]);

    const result: PaginatedResponse<Reel> = {
      data: reels,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };

    return NextResponse.json<ApiResponse<PaginatedResponse<Reel>>>(
      { success: true, data: result }
    );
  } catch (error) {
    console.error("Reels GET error:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "रिलहरू प्राप्त गर्दा त्रुटि भयो" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { error, session } = await requireRole(["ADMIN", "EDITOR"]);
    if (error === "unauthorized") return unauthorizedResponse();
    if (error === "forbidden") return forbiddenResponse();

    const contentType = request.headers.get("content-type");
    if (!contentType?.includes("application/json")) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Invalid content type" },
        { status: 415 }
      );
    }

    const body = await request.json();
    const { title, title_en, slug, video_url, thumbnail, description } = body;

    if (!title?.trim() || !slug?.trim() || !isEditorialUrl(video_url) || (thumbnail && !isEditorialUrl(thumbnail))) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "शीर्षक, स्लग र भिडियो URL आवश्यक छ" },
        { status: 400 }
      );
    }

    const existing = await prisma.reel.findUnique({ where: { slug } });
    if (existing) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "यो स्लग पहिले नै प्रयोग भइसकेको छ" },
        { status: 409 }
      );
    }

    const reel = await prisma.reel.create({
      data: {
        title,
        title_en: title_en || null,
        slug,
        video_url,
        is_active: body.is_active !== false,
        thumbnail: thumbnail || null,
        description: description || null,
      },
    });

    revalidateTag("public-home", { expire: 0 });
    await auditLog({
      adminId: session!.user.id,
      action: "CREATE",
      entity: "Reel",
      entityId: reel.id,
      newValue: { title: reel.title, slug: reel.slug },
    });

    return NextResponse.json<ApiResponse>(
      { success: true, data: reel },
      { status: 201 }
    );
  } catch (error) {
    console.error("Reel POST error:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "रिल सिर्जना गर्दा त्रुटि भयो" },
      { status: 500 }
    );
  }
}
