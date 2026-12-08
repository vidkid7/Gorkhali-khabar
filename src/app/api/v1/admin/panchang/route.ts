import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole, unauthorizedResponse, forbiddenResponse } from "@/lib/auth-helpers";
import { auditLog } from "@/lib/audit";
import type { ApiResponse } from "@/types";

const entrySchema = z.object({
  bs_year: z.coerce.number().int().min(1900).max(2200),
  bs_month: z.coerce.number().int().min(1).max(12),
  bs_day: z.coerce.number().int().min(1).max(32),
  ad_date: z.string().date(),
  tithi: z.string().max(255).nullable().optional(),
  nakshatra: z.string().max(255).nullable().optional(),
  yoga: z.string().max(255).nullable().optional(),
  karana: z.string().max(255).nullable().optional(),
  sunrise: z.string().max(255).nullable().optional(),
  sunset: z.string().max(255).nullable().optional(),
  moonrise: z.string().max(255).nullable().optional(),
  rahukaal: z.string().max(255).nullable().optional(),
});

export async function GET() {
  const auth = await requireRole(["ADMIN", "EDITOR"]);
  if (auth.error) return auth.error === "unauthorized" ? unauthorizedResponse() : forbiddenResponse();
  try {
    const entries = await prisma.panchangData.findMany({ orderBy: { ad_date: "desc" }, take: 500 });
    return NextResponse.json<ApiResponse>({ success: true, data: entries });
  } catch (error) {
    console.error("Admin panchang list failed:", error);
    return NextResponse.json<ApiResponse>({ success: false, error: "पञ्चाङ्ग प्राप्त गर्दा त्रुटि भयो" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireRole(["ADMIN", "EDITOR"]);
  if (auth.error) return auth.error === "unauthorized" ? unauthorizedResponse() : forbiddenResponse();
  try {
    const parsed = entrySchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: parsed.error.issues.map((issue) => issue.message).join(", ") },
        { status: 400 },
      );
    }
    const { ad_date, ...fields } = parsed.data;
    const date = new Date(`${ad_date}T00:00:00.000Z`);
    const existing = await prisma.panchangData.findUnique({
      where: { bs_year_bs_month_bs_day: { bs_year: fields.bs_year, bs_month: fields.bs_month, bs_day: fields.bs_day } },
    });
    const record = await prisma.panchangData.upsert({
      where: { bs_year_bs_month_bs_day: { bs_year: fields.bs_year, bs_month: fields.bs_month, bs_day: fields.bs_day } },
      create: { ...fields, ad_date: date },
      update: { ...fields, ad_date: date },
    });
    await auditLog({
      adminId: auth.session!.user.id,
      action: existing ? "UPDATE" : "CREATE",
      entity: "PanchangData",
      entityId: record.id,
      oldValue: existing ?? undefined,
      newValue: record,
    });
    return NextResponse.json<ApiResponse>({ success: true, data: record }, { status: 201 });
  } catch (error) {
    console.error("Admin panchang save failed:", error);
    return NextResponse.json<ApiResponse>({ success: false, error: "पञ्चाङ्ग सुरक्षित गर्दा त्रुटि भयो" }, { status: 500 });
  }
}
