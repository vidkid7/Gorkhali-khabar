import { prisma } from "@/lib/prisma";
import { adminPath } from "@/lib/admin-path";
import { requirePageRole } from "@/lib/auth-helpers";
import { AdminRashifalActions, AdminRashifalRow } from "./AdminRashifalActions";

export const dynamic = "force-dynamic";

export default async function AdminRashifalPage({ searchParams }: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  await requirePageRole(["ADMIN", "EDITOR"]);
  const { page: pageParam } = await searchParams;
  const requestedPage = typeof pageParam === "string" ? Number(pageParam) : 1;
  const pageSize = 24;
  const totalPages = Math.max(1, Math.ceil(await prisma.rashifal.count() / pageSize));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0
    ? Math.min(requestedPage, totalPages)
    : 1;
  const entriesRaw = await prisma.rashifal.findMany({
    orderBy: [{ ad_date: "desc" }, { sign: "asc" }, { id: "asc" }],
    skip: (page - 1) * pageSize,
    take: pageSize,
  });
  const entries = entriesRaw.map((r) => ({
    id: r.id,
    sign: r.sign,
    sign_ne: r.sign_ne,
    bs_year: r.bs_year,
    bs_month: r.bs_month,
    bs_day: r.bs_day,
    ad_date: r.ad_date.toISOString(),
    prediction: r.prediction,
    prediction_en: r.prediction_en,
    rating: r.rating,
  }));

  const signs = ["mesh", "brish", "mithun", "karkat", "simha", "kanya", "tula", "brishchik", "dhanu", "makar", "kumbha", "meen"];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Rashifal / राशिफल</h1>
      </div>

      <AdminRashifalActions signs={signs} />

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr style={{ borderBottom: "1px solid var(--border)" }}>
              <th className="text-left p-3 font-medium" style={{ color: "var(--muted)" }}>Sign</th>
              <th className="text-left p-3 font-medium" style={{ color: "var(--muted)" }}>Date</th>
              <th className="text-left p-3 font-medium" style={{ color: "var(--muted)" }}>Prediction</th>
              <th className="text-center p-3 font-medium" style={{ color: "var(--muted)" }}>Rating</th>
              <th className="text-left p-3 font-medium" style={{ color: "var(--muted)" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((r) => (
              <AdminRashifalRow key={r.id} entry={r} signs={signs} />
            ))}
          </tbody>
        </table>
        {!entries.length && (
          <p className="text-center py-8 text-sm" style={{ color: "var(--muted)" }}>No rashifal entries found</p>
        )}
      </div>

      {totalPages > 1 && (
        <nav aria-label="Rashifal pagination" className="flex flex-wrap items-center justify-center gap-2">
          {page > 1 && (
            <a href={adminPath(`/rashifal?page=${page - 1}`)} className="btn-secondary text-sm">Previous</a>
          )}
          <span className="px-3 text-sm" style={{ color: "var(--muted)" }}>Page {page} of {totalPages}</span>
          {page < totalPages && (
            <a href={adminPath(`/rashifal?page=${page + 1}`)} className="btn-secondary text-sm">Next</a>
          )}
        </nav>
      )}
    </div>
  );
}
