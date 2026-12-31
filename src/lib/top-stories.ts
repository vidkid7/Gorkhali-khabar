import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

type Placement = { id?: string; status: string; homepage_position?: number | null };

// Older clients select a slot without sending the visibility checkbox.
export function normalizeHomepagePlacement(data: { show_on_homepage?: boolean; homepage_position?: number | null }) {
  if (data.show_on_homepage === false) data.homepage_position = null;
  else if (data.homepage_position) data.show_on_homepage = true;
}

export async function saveWithSlot<T>(next: Placement, save: (tx: Prisma.TransactionClient) => Promise<T>, existing?: Placement) {
  if (!next.homepage_position || next.status !== "PUBLISHED") return save(prisma);
  return prisma.$transaction(async tx => {
    const previous = await tx.article.findFirst({
      where: { homepage_position: next.homepage_position, status: "PUBLISHED", id: existing?.id ? { not: existing.id } : undefined },
      select: { id: true },
    });
    // Free the unique position before swapping. A failed save rolls back both changes.
    if (previous) await tx.article.update({ where: previous, data: { homepage_position: null } });
    const saved = await save(tx);
    if (previous && existing?.status === "PUBLISHED" && existing.homepage_position) {
      await tx.article.update({ where: previous, data: { homepage_position: existing.homepage_position } });
    }
    return saved;
  });
}
