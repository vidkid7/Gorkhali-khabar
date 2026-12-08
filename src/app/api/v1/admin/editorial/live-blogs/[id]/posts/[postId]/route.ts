import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, unauthorizedResponse, forbiddenResponse, notFoundResponse } from "@/lib/auth-helpers";
import { auditLog } from "@/lib/audit";
import type { ApiResponse } from "@/types";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; postId: string }> },
) {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error) return auth.error === "unauthorized" ? unauthorizedResponse() : forbiddenResponse();
  const { id, postId } = await params;
  try {
    const post = await prisma.liveBlogPost.findFirst({
      where: { id: postId, live_blog_id: id },
      select: { id: true },
    });
    if (!post) return notFoundResponse("लाइभ अपडेट फेला परेन");
    await prisma.liveBlogPost.delete({ where: { id: postId } });
    await auditLog({ adminId: auth.session!.user.id, action: "DELETE", entity: "LiveBlogPost", entityId: postId });
    return NextResponse.json<ApiResponse>({ success: true });
  } catch (error) {
    console.error("Live blog post delete failed:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "लाइभ अपडेट हटाउँदा त्रुटि भयो" },
      { status: 500 },
    );
  }
}
