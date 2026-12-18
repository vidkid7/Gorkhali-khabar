import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { forbiddenResponse, requireRole, unauthorizedResponse } from "@/lib/auth-helpers";
import type { UserRole } from "@/lib/auth-types";
import { authorizeCloudinaryUpload, getCloudinaryUploadRecord, readUploadClaim, uploadDetailsSchema } from "@/lib/cloudinary-upload";
import { mediaUploadPolicy } from "@/lib/media-upload-policy";
import { prisma } from "@/lib/prisma";
import { resolveStorageProviderType } from "@/lib/storage";

const roles: UserRole[] = ["ADMIN", "EDITOR", "AUTHOR"];
const completionSchema = z.object({ token: z.string().min(1).max(18000) });

function failure(error: string, status: number) {
  return NextResponse.json({ success: false, error }, { status });
}

export async function POST(request: Request) {
  const { error, session } = await requireRole(roles);
  if (error === "unauthorized") return unauthorizedResponse();
  if (error === "forbidden") return forbiddenResponse();

  const input = uploadDetailsSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return failure("Invalid file details.", 400);
  const policy = mediaUploadPolicy(input.data.mimeType);
  if (!policy) return failure("This file type is not supported.", 415);
  if (input.data.size > policy.maxBytes) return failure(`This file must be ${policy.maxMB} MB or smaller.`, 413);

  try {
    const data = resolveStorageProviderType() === "cloudinary"
      ? authorizeCloudinaryUpload(input.data, session!.user.id)
      : { mode: "local" };
    return NextResponse.json({ success: true, data }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return failure("Media upload is unavailable. Check the Cloudinary configuration.", 503);
  }
}

export async function PUT(request: Request) {
  const { error, session } = await requireRole(roles);
  if (error === "unauthorized") return unauthorizedResponse();
  if (error === "forbidden") return forbiddenResponse();

  const input = completionSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return failure("Invalid upload confirmation.", 400);

  try {
    if (resolveStorageProviderType() !== "cloudinary") return failure("Direct upload is unavailable.", 503);
    const claim = readUploadClaim(input.data.token, session!.user.id);
    if (!claim) return failure("This upload authorization is invalid or expired.", 403);
    const existing = await prisma.mediaFile.findUnique({ where: { id: claim.id } });
    if (existing) {
      if (existing.uploaded_by !== claim.userId) return failure("Invalid upload owner.", 403);
      return NextResponse.json({ success: true, data: existing });
    }

    const record = await getCloudinaryUploadRecord(claim);
    if (!record) return failure("Cloudinary could not verify this file. Check its size and format and retry.", 409);

    try {
      const media = await prisma.$transaction(async (tx) => {
        const created = await tx.mediaFile.create({ data: record });
        await tx.auditLog.create({
          data: {
            admin_id: claim.userId,
            action: "CREATE",
            entity: "MediaFile",
            entity_id: created.id,
            new_value: { filename: created.original_name, mime_type: created.mime_type },
          },
        });
        return created;
      });
      return NextResponse.json({ success: true, data: media }, { status: 201 });
    } catch (cause) {
      if (cause instanceof Prisma.PrismaClientKnownRequestError && cause.code === "P2002") {
        const created = await prisma.mediaFile.findUnique({ where: { id: claim.id } });
        if (created?.uploaded_by === claim.userId) return NextResponse.json({ success: true, data: created });
      }
      throw cause;
    }
  } catch {
    console.error("Direct media upload could not be registered");
    return failure("The upload could not be saved. Please try again.", 502);
  }
}
