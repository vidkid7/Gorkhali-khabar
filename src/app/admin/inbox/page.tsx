import Link from "next/link";
import { redirect } from "next/navigation";
import { adminPath } from "@/lib/admin-path";
import { requireRole } from "@/lib/auth-helpers";
import { contactTopics, isContactTopic } from "@/lib/contact-topics";
import { prisma } from "@/lib/prisma";

const pageSize = 20;

export default async function InboxPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { error } = await requireRole(["ADMIN", "EDITOR"]);
  if (error === "unauthorized") redirect(`/auth/login?callbackUrl=${encodeURIComponent(adminPath("/inbox"))}`);
  if (error) redirect(adminPath());

  const params = await searchParams;
  const requested = typeof params.page === "string" ? parseInt(params.page, 10) || 1 : 1;
  const total = await prisma.contactMessage.count();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.max(1, Math.min(totalPages, requested));
  const messages = await prisma.contactMessage.findMany({
    orderBy: [{ created_at: "desc" }, { id: "desc" }],
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-bold">Contact inbox</h1>
      {!messages.length && <p className="rounded-lg border border-border p-4">Messages from the website contact form will appear here.</p>}
      {messages.map((entry) => (
        <article key={entry.id} className="min-w-0 space-y-2 rounded-lg border border-border bg-surface p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">{isContactTopic(entry.topic) ? contactTopics[entry.topic].en : "Message"}</h2>
            <time className="text-sm text-muted" dateTime={entry.created_at.toISOString()}>
              {new Intl.DateTimeFormat("en-NP", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kathmandu" }).format(entry.created_at)} NPT
            </time>
          </div>
          <p className="break-words text-sm">{entry.name} · <a className="underline" href={`mailto:${encodeURIComponent(entry.email)}`}>{entry.email}</a></p>
          <p className="whitespace-pre-wrap break-words text-sm leading-7">{entry.message}</p>
        </article>
      ))}
      {totalPages > 1 && <nav className="flex items-center gap-4" aria-label="Contact inbox pages">
        {page > 1 && <Link href={`${adminPath("/inbox")}?page=${page - 1}`} className="underline">Previous</Link>}
        <span>{page} / {totalPages}</span>
        {page < totalPages && <Link href={`${adminPath("/inbox")}?page=${page + 1}`} className="underline">Next</Link>}
      </nav>}
    </section>
  );
}
