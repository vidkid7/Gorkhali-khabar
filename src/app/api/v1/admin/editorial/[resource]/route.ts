import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole, unauthorizedResponse, forbiddenResponse } from "@/lib/auth-helpers";
import { auditLog } from "@/lib/audit";
import { sanitizeArticleHtml } from "@/lib/html";
import { hasValidPlacement, normalizeContentPath } from "@/lib/content-placement";
import type { ApiResponse } from "@/types";
import type { Prisma } from "@prisma/client";

const resourceKeys = ["pages", "menus", "homepage-sections", "live-blogs", "web-stories"] as const;
type ResourceKey = (typeof resourceKeys)[number];

const pageSchema = z.object({
  slug: z.string().min(1).max(255).regex(/^[a-z0-9-]+$/),
  title: z.string().min(1).max(255),
  title_en: z.string().max(255).nullable().optional(),
  body: z.string().min(1),
  body_en: z.string().nullable().optional(),
  is_published: z.boolean().default(true),
  target_path: z.string().trim().max(255).nullable().optional(),
  placement: z.enum(["before", "after", "footer", "replace"]).nullable().optional(),
  sort_order: z.number().int().min(0).max(10000).optional(),
});
const menuSchema = z.object({
  location: z.string().min(1).max(64),
  label: z.string().min(1).max(255),
  label_en: z.string().max(255).nullable().optional(),
  href: z.string().min(1).max(255).refine((value) => value.startsWith("/") || /^https:\/\//i.test(value)),
  parent_id: z.string().max(255).nullable().optional(),
  sort_order: z.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
});
const sectionSchema = z.object({
  section_key: z.string().min(1).max(255).regex(/^[a-z0-9-]+$/),
  title: z.string().min(1).max(255),
  title_en: z.string().max(255).nullable().optional(),
  category_slug: z.string().max(255).nullable().optional(),
  layout: z.enum(["featured", "grid", "list"]).default("grid"),
  sort_order: z.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
});
const liveBlogSchema = z.object({
  slug: z.string().min(1).max(255).regex(/^[a-z0-9-]+$/),
  title: z.string().min(1).max(255),
  title_en: z.string().max(255).nullable().optional(),
  summary: z.string().nullable().optional(),
  summary_en: z.string().nullable().optional(),
  status: z.enum(["DRAFT", "LIVE", "ENDED"]).default("DRAFT"),
});
const webStorySchema = z.object({
  title: z.string().min(1).max(255),
  slug: z.string().min(1).max(255).regex(/^[a-z0-9-]+$/),
  category_id: z.string().max(255).nullable().optional(),
  slides: z.array(z.record(z.string(), z.unknown())).max(30),
  is_active: z.boolean().default(true),
});

function isResourceKey(value: string): value is ResourceKey {
  return resourceKeys.includes(value as ResourceKey);
}

function invalidResource() {
  return NextResponse.json<ApiResponse>(
    { success: false, error: "सम्पादन स्रोत फेला परेन" },
    { status: 404 },
  );
}

function validationFailure(error: z.ZodError) {
  return NextResponse.json<ApiResponse>(
    { success: false, error: error.issues.map((issue) => issue.message).join(", ") },
    { status: 400 },
  );
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ resource: string }> },
) {
  const { resource } = await params;
  const auth = await requireRole(resource === "web-stories" ? ["ADMIN", "EDITOR"] : ["ADMIN"]);
  if (auth.error) return auth.error === "unauthorized" ? unauthorizedResponse() : forbiddenResponse();
  if (!isResourceKey(resource)) return invalidResource();

  try {
    const rows = resource === "pages"
      ? await prisma.contentPage.findMany({ orderBy: { updated_at: "desc" } })
      : resource === "menus"
        ? await prisma.editorialMenu.findMany({ orderBy: [{ location: "asc" }, { sort_order: "asc" }] })
        : resource === "homepage-sections"
          ? await prisma.homepageSection.findMany({ orderBy: { sort_order: "asc" } })
          : resource === "live-blogs" ? await prisma.liveBlog.findMany({
              include: { posts: { orderBy: { created_at: "desc" }, take: 20 } },
              orderBy: { updated_at: "desc" },
            })
          : await prisma.webStory.findMany({
              include: { category: { select: { id: true, name: true } } },
              orderBy: { created_at: "desc" },
            });
    return NextResponse.json<ApiResponse>({ success: true, data: rows });
  } catch (error) {
    console.error("Editorial list request failed:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "सम्पादकीय सामग्री प्राप्त गर्दा त्रुटि भयो" },
      { status: 500 },
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ resource: string }> },
) {
  const { resource } = await params;
  const auth = await requireRole(resource === "web-stories" ? ["ADMIN", "EDITOR"] : ["ADMIN"]);
  if (auth.error) return auth.error === "unauthorized" ? unauthorizedResponse() : forbiddenResponse();
  if (!isResourceKey(resource)) return invalidResource();

  try {
    const body = await request.json();
    let record: { id: string };
    if (resource === "pages") {
      const parsed = pageSchema.safeParse(body);
      if (!parsed.success) return validationFailure(parsed.error);
      const target = parsed.data.target_path ?? null;
      if (!hasValidPlacement(target, parsed.data.placement ?? null)) return NextResponse.json({ success: false, error: "Choose a valid public route and placement." }, { status: 400 });
      record = await prisma.contentPage.create({
        data: {
          ...parsed.data,
          target_path: target ? normalizeContentPath(target) : null,
          body: sanitizeArticleHtml(parsed.data.body),
          body_en: parsed.data.body_en ? sanitizeArticleHtml(parsed.data.body_en) : null,
        },
      });
    } else if (resource === "menus") {
      const parsed = menuSchema.safeParse(body);
      if (!parsed.success) return validationFailure(parsed.error);
      record = await prisma.editorialMenu.create({ data: parsed.data });
    } else if (resource === "homepage-sections") {
      const parsed = sectionSchema.safeParse(body);
      if (!parsed.success) return validationFailure(parsed.error);
      record = await prisma.homepageSection.create({ data: parsed.data });
    } else if (resource === "live-blogs") {
      const parsed = liveBlogSchema.safeParse(body);
      if (!parsed.success) return validationFailure(parsed.error);
      record = await prisma.liveBlog.create({
        data: {
          ...parsed.data,
          summary: parsed.data.summary || null,
          summary_en: parsed.data.summary_en || null,
          started_at: parsed.data.status === "LIVE" ? new Date() : null,
          ended_at: parsed.data.status === "ENDED" ? new Date() : null,
        },
      });
    } else {
      const parsed = webStorySchema.safeParse(body);
      if (!parsed.success) return validationFailure(parsed.error);
      const { category_id, slides, ...fields } = parsed.data;
      record = await prisma.webStory.create({
        data: {
          ...fields,
          category_id: category_id || null,
          slides: slides as unknown as Prisma.InputJsonValue,
        },
      });
    }

    await auditLog({
      adminId: auth.session!.user.id,
      action: "CREATE",
      entity: `Editorial:${resource}`,
      entityId: record.id,
      newValue: body,
    });
    if (resource === "homepage-sections") {
      revalidateTag("homepage-sections", { expire: 0 });
      revalidateTag("public-home", { expire: 0 });
      revalidatePath("/");
    }
    return NextResponse.json<ApiResponse>({ success: true, data: record }, { status: 201 });
  } catch (error) {
    console.error("Editorial create request failed:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "सम्पादकीय सामग्री सिर्जना गर्दा त्रुटि भयो" },
      { status: 500 },
    );
  }
}
