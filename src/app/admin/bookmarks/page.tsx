"use client";

import { useCallback, useEffect, useState } from "react";

type BookmarkRecord = { id: string; created_at: string; user: { name: string | null; email: string } | null; article: { title: string; slug: string } | null };
type RankedArticle = { _count: { _all: number }; article: { title: string; slug: string } | null };
type RankedUser = { _count: { _all: number }; user: { name: string | null } | null };

export default function AdminBookmarksPage() {
  const [rows, setRows] = useState<BookmarkRecord[]>([]);
  const [popularArticles, setPopularArticles] = useState<RankedArticle[]>([]);
  const [activeUsers, setActiveUsers] = useState<RankedUser[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async (term: string) => {
    const response = await fetch(`/api/v1/admin/bookmarks${term ? `?search=${encodeURIComponent(term)}` : ""}`, { cache: "no-store" });
    const result = await response.json();
    if (response.ok && result.success) {
      setRows(result.data.bookmarks); setTotal(result.data.total);
      setPopularArticles(result.data.popularArticles); setActiveUsers(result.data.activeUsers);
    } else setMessage(result.error || "Unable to load bookmarks.");
  }, []);

  useEffect(() => { void load(""); }, [load]);

  async function remove(row: BookmarkRecord) {
    if (!window.confirm(`Remove bookmark for “${row.article?.title ?? "deleted article"}”?`)) return;
    const response = await fetch(`/api/v1/admin/bookmarks/${encodeURIComponent(row.id)}`, { method: "DELETE" });
    const result = await response.json();
    if (response.ok && result.success) { setMessage("Bookmark removed."); await load(search); }
    else setMessage(result.error || "Unable to remove bookmark.");
  }

  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-bold">Bookmarks</h1><p className="text-sm text-muted">{total.toLocaleString()} saved article records</p></div>
      <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); void load(search); }}><label className="sr-only" htmlFor="bookmark-search">Search article title</label><input id="bookmark-search" className="input" placeholder="Search article title" value={search} onChange={(event) => setSearch(event.target.value)} /><button className="btn-secondary">Search</button></form>
    </div>
    {message && <p className="text-sm text-muted" role="status">{message}</p>}
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="card p-4"><h2 className="mb-3 font-semibold">Most bookmarked articles</h2><ol className="space-y-2 text-sm">{popularArticles.map((row) => <li key={row.article?.slug} className="flex justify-between gap-3"><span>{row.article?.title ?? "Deleted article"}</span><strong>{row._count._all}</strong></li>)}</ol></section>
      <section className="card p-4"><h2 className="mb-3 font-semibold">Readers with most bookmarks</h2><ol className="space-y-2 text-sm">{activeUsers.map((row, index) => <li key={`${row.user?.name}-${index}`} className="flex justify-between gap-3"><span>{row.user?.name ?? "Unknown reader"}</span><strong>{row._count._all}</strong></li>)}</ol></section>
    </div>
    <section className="card overflow-x-auto p-4"><h2 className="mb-3 font-semibold">Recent bookmarks</h2><table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-muted"><th className="p-2">Article</th><th className="p-2">Reader</th><th className="p-2">Saved</th><th className="p-2">Action</th></tr></thead><tbody>
      {rows.map((row) => <tr key={row.id} className="border-b border-border/60"><td className="p-2">{row.article?.title ?? "Deleted article"}</td><td className="p-2">{row.user?.name || row.user?.email || "Deleted user"}</td><td className="p-2">{new Date(row.created_at).toLocaleDateString()}</td><td className="p-2"><button className="text-error" onClick={() => void remove(row)}>Remove</button></td></tr>)}
      {rows.length === 0 && <tr><td className="p-6 text-center text-muted" colSpan={4}>No bookmarks found.</td></tr>}
    </tbody></table></section>
  </div>;
}
