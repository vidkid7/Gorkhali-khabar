import { prisma } from "@/lib/prisma";

export function getPublicCategories() {
  return prisma.category.findMany({
    where: { is_active: true },
    orderBy: [{ sort_order: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      name_en: true,
      slug: true,
      description: true,
      color: true,
    },
  });
}
