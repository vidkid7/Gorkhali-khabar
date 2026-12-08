import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole, unauthorizedResponse, forbiddenResponse, notFoundResponse } from "@/lib/auth-helpers";
import { auditLog } from "@/lib/audit";
import { sanitizeArticleHtml } from "@/lib/html";
import type { ApiResponse } from "@/types";

const postSchema = z.object({
  title: z.string().max(255).nullable().optional(),
  body: z.string().min(1),
  body_en: z.string().nullable().optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error) return auth.error === "unauthorized" ? unauthorizedResponse() : forbiddenResponse();
  const { id: live_blog_id } = await params;

  try {
    const blog = await prisma.liveBlog.findUnique({ where: { id: live_blog_id }, select: { id: true } });
    if (!blog) return notFoundResponse("लाइभ ब्लग फेला परेन");
    const parsed = postSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: parsed.error.issues.map((issue) => issue.message).join(", ") },
        { status: 400 },
      );
    }
    const post = await prisma.liveBlogPost.create({
      data: {
        live_blog_id,
        author_id: auth.session!.user.id,
        title: parsed.data.title || null,
        body: sanitizeArticleHtml(parsed.data.body),
        body_en: parsed.data.body_en ? sanitizeArticleHtml(parsed.data.body_en) : null,
        published_at: new Date(),
      },
    });
    await auditLog({ adminId: auth.session!.user.id, action: "CREATE", entity: "LiveBlogPost", entityId: post.id, newValue: { live_blog_id } });
    return NextResponse.json<ApiResponse>({ success: true, data: post }, { status: 201 });
  } catch (error) {
    console.error("Live blog post create failed:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "लाइभ अपडेट सिर्जना गर्दा त्रुटि भयो" },
      { status: 500 },
    );
  }
}
