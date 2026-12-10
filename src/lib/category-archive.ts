import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";

async function loadPublicCategories() {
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

const getCachedPublicCategories = unstable_cache(
  loadPublicCategories,
  ["public-categories-v1"],
  { revalidate: 60, tags: ["public-categories"] },
);

export function getPublicCategories() {
  return getCachedPublicCategories();
}
