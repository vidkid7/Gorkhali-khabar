import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole, unauthorizedResponse, forbiddenResponse, notFoundResponse } from "@/lib/auth-helpers";
import { auditLog } from "@/lib/audit";
import { sanitizeArticleHtml } from "@/lib/html";
import { hasValidPlacement, normalizeContentPath } from "@/lib/content-placement";
import type { ApiResponse } from "@/types";
import type { Prisma } from "@prisma/client";

const pageSchema = z.object({
  slug: z.string().min(1).max(255).regex(/^[a-z0-9-]+$/).optional(),
  title: z.string().min(1).max(255).optional(),
  title_en: z.string().max(255).nullable().optional(),
  body: z.string().min(1).optional(),
  body_en: z.string().nullable().optional(),
  is_published: z.boolean().optional(),
  target_path: z.string().trim().max(255).nullable().optional(),
  placement: z.enum(["before", "after", "footer", "replace"]).nullable().optional(),
  sort_order: z.number().int().min(0).max(10000).optional(),
});
const menuSchema = z.object({
  location: z.string().min(1).max(64).optional(),
  label: z.string().min(1).max(255).optional(),
  label_en: z.string().max(255).nullable().optional(),
  href: z.string().min(1).max(255).refine((value) => value.startsWith("/") || /^https:\/\//i.test(value)).optional(),
  parent_id: z.string().max(255).nullable().optional(),
  sort_order: z.number().int().min(0).optional(),
  is_active: z.boolean().optional(),
});
const sectionSchema = z.object({
  section_key: z.string().min(1).max(255).regex(/^[a-z0-9-]+$/).optional(),
  title: z.string().min(1).max(255).optional(),
  title_en: z.string().max(255).nullable().optional(),
  category_slug: z.string().max(255).nullable().optional(),
  layout: z.enum(["featured", "grid", "list"]).optional(),
  sort_order: z.number().int().min(0).optional(),
  is_active: z.boolean().optional(),
});
const liveBlogSchema = z.object({
  slug: z.string().min(1).max(255).regex(/^[a-z0-9-]+$/).optional(),
  title: z.string().min(1).max(255).optional(),
  title_en: z.string().max(255).nullable().optional(),
  summary: z.string().nullable().optional(),
  summary_en: z.string().nullable().optional(),
  status: z.enum(["DRAFT", "LIVE", "ENDED"]).optional(),
});
const webStorySchema = z.object({
  title: z.string().min(1).max(255).optional(),
  slug: z.string().min(1).max(255).regex(/^[a-z0-9-]+$/).optional(),
  category_id: z.string().max(255).nullable().optional(),
  slides: z.array(z.record(z.string(), z.unknown())).max(30).optional(),
  is_active: z.boolean().optional(),
});

function validationFailure(error: z.ZodError) {
  return NextResponse.json<ApiResponse>(
    { success: false, error: error.issues.map((issue) => issue.message).join(", ") },
    { status: 400 },
  );
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ resource: string; id: string }> },
) {
  const { resource, id } = await params;
  const auth = await requireRole(resource === "web-stories" ? ["ADMIN", "EDITOR"] : ["ADMIN"]);
  if (auth.error) return auth.error === "unauthorized" ? unauthorizedResponse() : forbiddenResponse();
  try {
    const body = await request.json();
    let record: { id: string } | null = null;
    if (resource === "pages") {
      const parsed = pageSchema.safeParse(body);
      if (!parsed.success) return validationFailure(parsed.error);
      if ("target_path" in parsed.data || "placement" in parsed.data) {
        const current = await prisma.contentPage.findUnique({ where: { id }, select: { target_path: true, placement: true } });
        if (!current) return notFoundResponse("पृष्ठ फेला परेन");
        const path = parsed.data.target_path === undefined ? current.target_path : parsed.data.target_path;
        const placement = parsed.data.placement === undefined ? current.placement : parsed.data.placement;
        if (!hasValidPlacement(path, placement)) return NextResponse.json({ success: false, error: "Choose a valid public route and placement." }, { status: 400 });
        if (parsed.data.target_path !== undefined) parsed.data.target_path = path ? normalizeContentPath(path) : null;
      }
      const data = {
        ...parsed.data,
        ...(parsed.data.body !== undefined ? { body: sanitizeArticleHtml(parsed.data.body) } : {}),
        ...(parsed.data.body_en !== undefined
          ? { body_en: parsed.data.body_en ? sanitizeArticleHtml(parsed.data.body_en) : null }
          : {}),
      };
      record = await prisma.contentPage.update({ where: { id }, data });
    } else if (resource === "menus") {
      const parsed = menuSchema.safeParse(body);
      if (!parsed.success) return validationFailure(parsed.error);
      record = await prisma.editorialMenu.update({ where: { id }, data: parsed.data });
    } else if (resource === "homepage-sections") {
      const parsed = sectionSchema.safeParse(body);
      if (!parsed.success) return validationFailure(parsed.error);
      record = await prisma.homepageSection.update({ where: { id }, data: parsed.data });
    } else if (resource === "live-blogs") {
      const parsed = liveBlogSchema.safeParse(body);
      if (!parsed.success) return validationFailure(parsed.error);
      const current = await prisma.liveBlog.findUnique({ where: { id } });
      if (!current) return notFoundResponse("लाइभ ब्लग फेला परेन");
      const status = parsed.data.status ?? current.status;
      record = await prisma.liveBlog.update({
        where: { id },
        data: {
          ...parsed.data,
          ...(parsed.data.status === "LIVE" && current.status !== "LIVE" ? { started_at: new Date(), ended_at: null } : {}),
          ...(parsed.data.status === "ENDED" && current.status !== "ENDED" ? { ended_at: new Date() } : {}),
          ...(parsed.data.status === "DRAFT" ? { started_at: null, ended_at: null } : {}),
          status,
        },
      });
    } else if (resource === "web-stories") {
      const parsed = webStorySchema.safeParse(body);
      if (!parsed.success) return validationFailure(parsed.error);
      const { category_id, slides, ...fields } = parsed.data;
      const data: Prisma.WebStoryUncheckedUpdateInput = {
        ...fields,
        ...(category_id !== undefined ? { category_id: category_id || null } : {}),
        ...(slides !== undefined ? { slides: slides as unknown as Prisma.InputJsonValue } : {}),
      };
      record = await prisma.webStory.update({
        where: { id },
        data,
      });
    } else {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "सम्पादन स्रोत फेला परेन" },
        { status: 404 },
      );
    }

    await auditLog({
      adminId: auth.session!.user.id,
      action: "UPDATE",
      entity: `Editorial:${resource}`,
      entityId: id,
      newValue: body,
    });
    if (resource === "homepage-sections") {
      revalidateTag("homepage-sections", { expire: 0 });
      revalidateTag("public-home", { expire: 0 });
      revalidatePath("/");
    }
    return NextResponse.json<ApiResponse>({ success: true, data: record });
  } catch (error) {
    console.error("Editorial update request failed:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "सम्पादकीय सामग्री अद्यावधिक गर्दा त्रुटि भयो" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ resource: string; id: string }> },
) {
  const { resource, id } = await params;
  const auth = await requireRole(resource === "web-stories" ? ["ADMIN", "EDITOR"] : ["ADMIN"]);
  if (auth.error) return auth.error === "unauthorized" ? unauthorizedResponse() : forbiddenResponse();
  try {
    if (resource === "pages") await prisma.contentPage.delete({ where: { id } });
    else if (resource === "menus") await prisma.editorialMenu.delete({ where: { id } });
    else if (resource === "homepage-sections") await prisma.homepageSection.delete({ where: { id } });
    else if (resource === "live-blogs") {
      await prisma.$transaction([
        prisma.liveBlogPost.deleteMany({ where: { live_blog_id: id } }),
        prisma.liveBlog.delete({ where: { id } }),
      ]);
    } else if (resource === "web-stories") {
      await prisma.webStory.delete({ where: { id } });
    } else {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "सम्पादन स्रोत फेला परेन" },
        { status: 404 },
      );
    }
    await auditLog({ adminId: auth.session!.user.id, action: "DELETE", entity: `Editorial:${resource}`, entityId: id });
    if (resource === "homepage-sections") {
      revalidateTag("homepage-sections", { expire: 0 });
      revalidateTag("public-home", { expire: 0 });
      revalidatePath("/");
    }
    return NextResponse.json<ApiResponse>({ success: true });
  } catch (error) {
    console.error("Editorial delete request failed:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "सम्पादकीय सामग्री हटाउँदा त्रुटि भयो" },
      { status: 500 },
    );
  }
}
