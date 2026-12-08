import { PrismaClient } from "@prisma/client";
import { z } from "zod";
import { normalizeEmail } from "../src/lib/security";
import { seedSiteDefaults } from "./site-defaults";

const prisma = new PrismaClient();

async function main() {
  const rawEmail = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim();
  const email = rawEmail ? normalizeEmail(rawEmail) : "";
  if (email && !z.string().email().max(254).safeParse(email).success) {
    throw new Error("Supply a valid BOOTSTRAP_ADMIN_EMAIL.");
  }

  await seedSiteDefaults(prisma);
  console.log("Site defaults are ready.");

  if (!email) return;
  const result = await prisma.user.createMany({
    data: {
      name: "Site Administrator",
      email,
      emailVerified: null,
      password_hash: null,
      role: "ADMIN",
      is_active: true,
    },
    skipDuplicates: true,
  });
  console.log(result.count
    ? "Administrator profile created. Sign up or sign in through Supabase Auth with this email to link the account."
    : "The supplied email already belongs to an account.");
}

main()
  .catch(error => { console.error(error.message); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
