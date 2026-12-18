import "server-only";

import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { normalizeEmail } from "@/lib/security";
import type { AppSession } from "@/lib/auth-types";
import type { UserRole } from "@/lib/auth-types";

const userRoles = new Set<UserRole>(["ADMIN", "EDITOR", "AUTHOR", "READER"]);

async function resolveAppUser(
  supabaseUserId: string,
  email: string,
  emailVerified: boolean,
  name: string | null,
) {
  const linkedUser = await prisma.user.findUnique({
    where: { supabase_user_id: supabaseUserId },
  });
  if (linkedUser) return linkedUser;

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    // Only link a legacy app account to a verified Supabase identity.
    if (existingUser.supabase_user_id || !emailVerified) return null;

    await prisma.user.updateMany({
      where: { id: existingUser.id, supabase_user_id: null },
      data: {
        supabase_user_id: supabaseUserId,
        emailVerified: new Date(),
      },
    });
    return prisma.user.findUnique({ where: { supabase_user_id: supabaseUserId } });
  }

  try {
    return await prisma.user.create({
      data: {
        supabase_user_id: supabaseUserId,
        email,
        name,
        role: "READER",
        emailVerified: emailVerified ? new Date() : null,
      },
    });
  } catch {
    // Another request may have created or linked this identity concurrently.
    return prisma.user.findUnique({ where: { supabase_user_id: supabaseUserId } });
  }
}

export async function auth(): Promise<AppSession | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  // Email verification is not a standard top-level JWT claim in Supabase.
  // Read the authenticated user from Auth so legacy app accounts are linked
  // only after Supabase confirms their email address.
  const { data, error } = await supabase.auth.getUser();
  const supabaseUser = data?.user;
  if (error || !supabaseUser?.id || typeof supabaseUser.email !== "string") {
    return null;
  }

  const email = normalizeEmail(supabaseUser.email);
  if (!email) return null;

  const metadata = supabaseUser.user_metadata;
  const name =
    metadata && typeof metadata === "object" &&
    typeof (metadata as Record<string, unknown>).name === "string"
      ? String((metadata as Record<string, unknown>).name).slice(0, 120)
      : null;
  const emailVerified = Boolean(supabaseUser.email_confirmed_at);

  const user = await resolveAppUser(supabaseUser.id, email, emailVerified, name);
  if (!user?.is_active || !userRoles.has(user.role as UserRole)) return null;

  if (emailVerified && !user.emailVerified) {
    const emailVerifiedAt = new Date();
    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerified: emailVerifiedAt },
    });
    user.emailVerified = emailVerifiedAt;
  }

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      role: user.role as UserRole,
      email_verified: user.emailVerified?.toISOString() ?? null,
      session_version: user.session_version,
    },
  };
}
