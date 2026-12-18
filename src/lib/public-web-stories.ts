import type { Prisma } from "@prisma/client";

export function buildPublicWebStoryWhere(): Prisma.WebStoryWhereInput {
  return { is_active: true, NOT: { slug: { startsWith: "demo-" } } };
}
