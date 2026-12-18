import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { forbiddenResponse, requireRole, unauthorizedResponse } from "@/lib/auth-helpers";
import type { AdPositionType } from "@/lib/domain-types";
import type { ApiResponse } from "@/types";

const VALID_TYPES: AdPositionType[] = ["HEADER", "SIDEBAR", "IN_ARTICLE", "FOOTER", "BETWEEN_SECTIONS", "POPUP"];

function parseDimension(value: unknown): { valid: boolean; value?: number | null } {
  if (value === undefined || value === null || value === "") {
    return { valid: true, value: undefined };
  }
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > 10000) {
    return { valid: false };
  }
  return { valid: true, value: parsed };
}

function isUniqueViolation(error: unknown) {
  return error instanceof Error && "code" in error && (error as { code: string }).code === "P2002";
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { error, session } = await requireRole(["ADMIN"]);
    if (error === "unauthorized") return unauthorizedResponse();
    if (error === "forbidden") return forbiddenResponse();
    if (!request.headers.get("content-type")?.includes("application/json")) {
      return NextResponse.json<ApiResponse>({ success: false, error: "Invalid content type" }, { status: 415 });
    }

    const { id } = await params;
    const existing = await prisma.adPosition.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json<ApiResponse>({ success: false, error: "Ad position not found" }, { status: 404 });
    }

    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json<ApiResponse>({ success: false, error: "Invalid request body" }, { status: 400 });
    }

    const updateData: {
      name?: string;
      type?: AdPositionType;
      width?: number | null;
      height?: number | null;
      is_active?: boolean;
    } = {};

    if (body.name !== undefined) {
      if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 255) {
        return NextResponse.json<ApiResponse>({ success: false, error: "Name must contain 1–255 characters" }, { status: 400 });
      }
      updateData.name = body.name.trim();
    }
    if (body.type !== undefined) {
      if (typeof body.type !== "string" || !VALID_TYPES.includes(body.type as AdPositionType)) {
        return NextResponse.json<ApiResponse>({ success: false, error: "Invalid ad position type" }, { status: 400 });
      }
      updateData.type = body.type as AdPositionType;
    }
    if (body.width !== undefined) {
      const width = parseDimension(body.width);
      if (!width.valid) return NextResponse.json<ApiResponse>({ success: false, error: "Width must be a whole number from 1 to 10000" }, { status: 400 });
      updateData.width = width.value ?? null;
    }
    if (body.height !== undefined) {
      const height = parseDimension(body.height);
      if (!height.valid) return NextResponse.json<ApiResponse>({ success: false, error: "Height must be a whole number from 1 to 10000" }, { status: 400 });
      updateData.height = height.value ?? null;
    }
    if (body.is_active !== undefined) {
      if (typeof body.is_active !== "boolean") {
        return NextResponse.json<ApiResponse>({ success: false, error: "is_active must be a boolean" }, { status: 400 });
      }
      updateData.is_active = body.is_active;
    }
    if (Object.keys(updateData).length === 0) {
      return NextResponse.json<ApiResponse>({ success: false, error: "No valid fields to update" }, { status: 400 });
    }

    const position = await prisma.adPosition.update({ where: { id }, data: updateData });
    await auditLog({
      adminId: session!.user.id,
      action: "UPDATE",
      entity: "AdPosition",
      entityId: id,
      oldValue: existing,
      newValue: position,
    });

    return NextResponse.json<ApiResponse>({ success: true, data: position });
  } catch (error) {
    console.error("Ad position PATCH error:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: isUniqueViolation(error) ? "Position name already exists" : "Failed to update ad position" },
      { status: isUniqueViolation(error) ? 409 : 500 },
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { error, session } = await requireRole(["ADMIN"]);
    if (error === "unauthorized") return unauthorizedResponse();
    if (error === "forbidden") return forbiddenResponse();

    const { id } = await params;
    const existing = await prisma.adPosition.findUnique({
      where: { id },
      include: { _count: { select: { advertisements: true } } },
    });
    if (!existing) {
      return NextResponse.json<ApiResponse>({ success: false, error: "Ad position not found" }, { status: 404 });
    }
    if (existing._count.advertisements > 0) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Remove or move assigned ads before deleting this position" },
        { status: 409 },
      );
    }

    await prisma.adPosition.delete({ where: { id } });
    await auditLog({
      adminId: session!.user.id,
      action: "DELETE",
      entity: "AdPosition",
      entityId: id,
      oldValue: { name: existing.name, type: existing.type },
    });
    return NextResponse.json<ApiResponse>({ success: true, data: { id } });
  } catch (error) {
    console.error("Ad position DELETE error:", error);
    return NextResponse.json<ApiResponse>({ success: false, error: "Failed to delete ad position" }, { status: 500 });
  }
}
