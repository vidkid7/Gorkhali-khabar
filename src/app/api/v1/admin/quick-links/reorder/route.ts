import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { forbiddenResponse, notFoundResponse, requireRole, unauthorizedResponse } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

const reorderSchema = z.object({
  id: z.string().min(1).max(255),
  neighborId: z.string().min(1).max(255),
  direction: z.enum(["up", "down"]),
});

export async function POST(request: NextRequest) {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error === "unauthorized") return unauthorizedResponse();
  if (auth.error === "forbidden") return forbiddenResponse();

  const input = reorderSchema.safeParse(await request.json().catch(() => null));
  if (!input.success || input.data.id === input.data.neighborId) {
    return NextResponse.json({ success: false, error: "Invalid reorder request." }, { status: 400 });
  }

  const { id, neighborId, direction } = input.data;
  try {
    const result = await prisma.$transaction(async (tx) => {
      const links = await tx.quickLink.findMany({
        orderBy: [{ sort_order: "asc" }, { created_at: "asc" }, { id: "asc" }],
        select: { id: true, sort_order: true },
      });
      const index = links.findIndex((link) => link.id === id);
      if (index === -1) return "missing";
      const neighbor = index + (direction === "up" ? -1 : 1);
      if (links[neighbor]?.id !== neighborId) return "conflict";

      const before = links.map((link) => link.id);
      [links[index], links[neighbor]] = [links[neighbor], links[index]];
      for (const [sort_order, link] of links.entries()) {
        if (link.sort_order !== sort_order) {
          await tx.quickLink.update({ where: { id: link.id }, data: { sort_order } });
        }
      }
      await tx.auditLog.create({
        data: {
          admin_id: auth.session!.user.id,
          action: "UPDATE",
          entity: "QuickLink",
          entity_id: id,
          old_value: { order: before },
          new_value: { order: links.map((link) => link.id) },
        },
      });
      return "saved";
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    if (result === "missing") return notFoundResponse();
    if (result === "conflict") return orderConflict();
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
      return orderConflict();
    }
    console.error("Quick links reorder error:", error);
    return NextResponse.json({ success: false, error: "Unable to reorder quick links." }, { status: 500 });
  }
}

function orderConflict() {
  return NextResponse.json(
    { success: false, error: "The link order changed. Check the refreshed list and try again." },
    { status: 409 },
  );
}
