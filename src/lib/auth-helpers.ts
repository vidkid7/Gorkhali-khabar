import { NextResponse } from "next/server";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { AppSession, UserRole } from "@/lib/auth-types";
import type { ApiResponse } from "@/types";

export async function getSession(): Promise<AppSession | null> {
  const session = await auth();
  if (!session?.user?.id) return null;

  const currentUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true, is_active: true, session_version: true, emailVerified: true },
  });
  if (
    !currentUser?.is_active ||
    currentUser.role !== session.user.role ||
    currentUser.session_version !== session.user.session_version
  ) {
    return null;
  }

  return {
    user: {
      id: session.user.id,
      name: session.user.name ?? null,
      email: session.user.email ?? "",
      image: session.user.image ?? null,
      role: session.user.role,
      email_verified: currentUser.emailVerified?.toISOString() ?? null,
      session_version: session.user.session_version,
    },
  };
}

export async function requireAuth() {
  const session = await getSession();

  if (!session?.user) {
    return { error: "unauthorized" as const, session: null };
  }

  return { error: null, session };
}

export async function requireRole(roles: UserRole[]) {
  const { error, session } = await requireAuth();

  if (error) {
    return { error, session: null };
  }
  if (!roles.includes(session.user.role)) {
    return { error: "forbidden" as const, session: null };
  }

  return { error: null, session };
}

export async function requirePageRole(roles: UserRole[]): Promise<AppSession> {
  const { error, session } = await requireRole(roles);

  if (error === "unauthorized") redirect("/auth/login");
  if (error === "forbidden") redirect("/");

  return session!;
}

export function unauthorizedResponse() {
  return NextResponse.json<ApiResponse>(
    { success: false, error: "प्रमाणीकरण आवश्यक छ" },
    { status: 401 },
  );
}

export function forbiddenResponse() {
  return NextResponse.json<ApiResponse>(
    { success: false, error: "अनुमति छैन" },
    { status: 403 },
  );
}

export function notFoundResponse(message = "स्रोत फेला परेन") {
  return NextResponse.json<ApiResponse>(
    { success: false, error: message },
    { status: 404 },
  );
}
