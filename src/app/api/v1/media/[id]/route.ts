import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, unauthorizedResponse, forbiddenResponse } from "@/lib/auth-helpers";
import { auditLog } from "@/lib/audit";
import { getStorageProvider } from "@/lib/storage";
import type { ApiResponse } from "@/types";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error, session } = await requireRole(["ADMIN", "EDITOR", "AUTHOR"]);
    if (error === "unauthorized") return unauthorizedResponse();
    if (error === "forbidden") return forbiddenResponse();

    const { id } = await params;

    const existing = await prisma.mediaFile.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "मिडिया फाइल फेला परेन" },
        { status: 404 }
      );
    }

    const body = await request.json();
    const updateData: Record<string, unknown> = {};
    if (body.alt_text !== undefined) updateData.alt_text = body.alt_text;

    const mediaFile = await prisma.mediaFile.update({
      where: { id },
      data: updateData,
    });

    await auditLog({
      adminId: session!.user.id,
      action: "UPDATE",
      entity: "MediaFile",
      entityId: mediaFile.id,
      oldValue: { alt_text: existing.alt_text },
      newValue: { alt_text: mediaFile.alt_text },
    });

    return NextResponse.json<ApiResponse>({ success: true, data: mediaFile });
  } catch (error) {
    console.error("Media PUT error:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "मिडिया फाइल अपडेट गर्दा त्रुटि भयो" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error, session } = await requireRole(["ADMIN"]);
    if (error === "unauthorized") return unauthorizedResponse();
    if (error === "forbidden") return forbiddenResponse();

    const { id } = await params;

    const existing = await prisma.mediaFile.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "मिडिया फाइल फेला परेन" },
        { status: 404 }
      );
    }

    const variants = existing.variants as Record<string, string> | null;
    const publicId = variants?.cloudinary_public_id;
    const resourceType = variants?.cloudinary_resource_type ??
      (existing.mime_type.startsWith("video/") ? "video" : "image");

    // URL-registered media is a reference to a remote asset, not an upload owned
    // by this app. Only call a storage provider for uploads we can identify.
    const isLocalUpload = /^\/uploads\/[^/?#]+$/.test(existing.url);
    if (publicId || isLocalUpload) {
      await getStorageProvider().delete(
        existing.url,
        publicId,
        resourceType as "image" | "video" | "raw",
      );
    }

    await prisma.mediaFile.delete({ where: { id } });

    await auditLog({
      adminId: session!.user.id,
      action: "DELETE",
      entity: "MediaFile",
      entityId: id,
      oldValue: { filename: existing.original_name },
    });

    return NextResponse.json<ApiResponse>({ success: true, data: { id } });
  } catch (error) {
    console.error("Media DELETE error:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "मिडिया फाइल मेटाउँदा त्रुटि भयो" },
      { status: 500 }
    );
  }
}
