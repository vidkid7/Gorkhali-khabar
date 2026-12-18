import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, unauthorizedResponse, forbiddenResponse } from "@/lib/auth-helpers";
import type { ApiResponse } from "@/types";
import type { AdPositionType } from "@/lib/domain-types";

const VALID_TYPES: AdPositionType[] = ["HEADER", "SIDEBAR", "IN_ARTICLE", "FOOTER", "BETWEEN_SECTIONS", "POPUP"];

function parseDimension(value: unknown): { valid: boolean; value?: number | null } {
  if (value === undefined || value === null || value === "") {
    return { valid: true, value: null };
  }
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > 10000) {
    return { valid: false };
  }
  return { valid: true, value: parsed };
}

export async function GET() {
  try {
    const positions = await prisma.adPosition.findMany({
      orderBy: { created_at: "desc" },
    });
    return NextResponse.json<ApiResponse>({ success: true, data: positions });
  } catch (error) {
    console.error("Ad positions GET error:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "Failed to fetch ad positions" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { error } = await requireRole(["ADMIN"]);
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
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const { type } = body;
    const width = parseDimension(body.width);
    const height = parseDimension(body.height);

    if (!name || name.length > 255 || !type) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "A position name (up to 255 characters) and type are required" },
        { status: 400 }
      );
    }

    if (!width.valid || !height.valid) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Width and height must be whole numbers from 1 to 10000" },
        { status: 400 }
      );
    }

    if (!VALID_TYPES.includes(type as AdPositionType)) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: `Invalid type. Must be one of: ${VALID_TYPES.join(", ")}` },
        { status: 400 }
      );
    }

    const position = await prisma.adPosition.create({
      data: {
        name,
        type: type as AdPositionType,
        width: width.value ?? null,
        height: height.value ?? null,
      },
    });

    return NextResponse.json<ApiResponse>(
      { success: true, data: position },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("Ad position POST error:", error);
    const isUniqueViolation = error instanceof Error && "code" in error && (error as { code: string }).code === "P2002";
    return NextResponse.json<ApiResponse>(
      { success: false, error: isUniqueViolation ? "Position name already exists" : "Failed to create position" },
      { status: isUniqueViolation ? 409 : 500 }
    );
  }
}
