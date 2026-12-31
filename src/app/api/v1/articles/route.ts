import { normalizeHomepagePlacement, saveWithSlot } from "@/lib/top-stories";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { readPagination } from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import { articleSchema } from "@/lib/validations";
import { requireRole, unauthorizedResponse, forbiddenResponse } from "@/lib/auth-helpers";
import { auditLog } from "@/lib/audit";
import { sanitizeArticleHtml, hasArticleBody } from "@/lib/html";
import { buildPublicArticleWhere, featureTime } from "@/lib/public-articles";
import { publicArticleListSelect } from "@/lib/public-detail-data";
import { cacheDel } from "@/lib/redis";
import type { ApiResponse, PaginatedResponse } from "@/types";
import type { Prisma } from "@prisma/client";

type PublicArticleListItem = Prisma.ArticleGetPayload<{
  select: typeof publicArticleListSelect;
}>;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const { page, pageSize, skip } = readPagination(searchParams, 10);
    const category = searchParams.get("category");
    const tag = searchParams.get("tag");
    const search = searchParams.get("search");

    const where = { ...buildPublicArticleWhere({ category, tag, search }), published_at: { lte: new Date() } };

    const [articles, total] = await Promise.all([
      prisma.article.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: [{ published_at: "desc" }, { short_id: "desc" }],
        select: publicArticleListSelect,
      }),
      prisma.article.count({ where }),
    ]);

    const result: PaginatedResponse<PublicArticleListItem> = {
      data: articles,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };

    return NextResponse.json<ApiResponse<PaginatedResponse<PublicArticleListItem>>>(
      { success: true, data: result }
    );
  } catch (error) {
    console.error("Articles GET error:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "लेखहरू प्राप्त गर्दा त्रुटि भयो" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get("content-type");
    if (!contentType?.includes("application/json")) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Invalid content type" },
        { status: 415 }
      );
    }

    const contentLength = request.headers.get("content-length");
    if (contentLength && parseInt(contentLength) > 10 * 1024 * 1024) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Payload too large" },
        { status: 413 }
      );
    }

    const { error, session } = await requireRole(["AUTHOR", "EDITOR", "ADMIN"]);
    if (error === "unauthorized") return unauthorizedResponse();
    if (error === "forbidden") return forbiddenResponse();

    const body = await request.json();
    const parsed = articleSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { tag_ids, ...articleData } = parsed.data;

    const second = articleData.homepage_second_image;
    const first = articleData.featured_image;
    if (second && (!first?.trim() || first.trim() === second)) {
      return NextResponse.json({ success: false, error: "Choose two different images for the homepage." }, { status: 400 });
    }

    // Sanitize HTML content to prevent XSS
    if (articleData.content) {
      articleData.content = sanitizeArticleHtml(articleData.content);
      if (!hasArticleBody(articleData.content)) {
        return NextResponse.json({ success: false, error: "Add text, an image, or a video to the article body." }, { status: 400 });
      }
    }
    if (articleData.content_en) {
      articleData.content_en = sanitizeArticleHtml(articleData.content_en);
    }

    const wordCount = articleData.content
      .replace(/<[^>]*>/g, "")
      .split(/\s+/)
      .filter(Boolean).length;
    const readingTime = Math.ceil(wordCount / 200);

    if (session!.user.role === "AUTHOR" && (articleData.homepage_position || articleData.show_on_homepage)) return forbiddenResponse();
    normalizeHomepagePlacement(articleData);
    const article = await saveWithSlot(articleData, tx => tx.article.create({
      data: {
        ...articleData,
        featured_at: featureTime(null, articleData),
        word_count: wordCount,
        reading_time: readingTime,
        author_id: session!.user.id,
        published_at: articleData.status === "PUBLISHED" ? new Date(Math.floor(Date.now() / 1000) * 1000) : null,
        tags: tag_ids?.length
          ? { create: tag_ids.map((tagId: string) => ({ tag_id: tagId })) }
          : undefined,
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        author: { select: { id: true, name: true, image: true } },
        tags: { include: { tag: { select: { id: true, name: true, slug: true } } } },
      },
    }));

    await auditLog({
      adminId: session!.user.id,
      action: "CREATE",
      entity: "Article",
      entityId: article.id,
      newValue: { show_on_homepage: article.show_on_homepage, homepage_position: article.homepage_position, title: article.title, slug: article.slug, status: article.status },
    });

    await cacheDel("home:featured");
    await cacheDel("home:trending");
    revalidateTag("public-articles", { expire: 0 });
    revalidateTag("public-tag-articles", { expire: 0 });
    revalidateTag("public-home", { expire: 0 });
    revalidatePath("/");

    return NextResponse.json<ApiResponse>(
      { success: true, data: article },
      { status: 201 }
    );
  } catch (error) {
    console.error("Article POST error:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "लेख सिर्जना गर्दा त्रुटि भयो" },
      { status: 500 }
    );
  }
}
