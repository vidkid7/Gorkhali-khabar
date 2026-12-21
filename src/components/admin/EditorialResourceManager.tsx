"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

import { RichEditor } from "@/components/admin/RichEditor";
import { hasValidPlacement, replacementPaths } from "@/lib/content-placement";

type Resource = "pages" | "menus" | "homepage-sections" | "live-blogs" | "web-stories";
type Field = {
  key: string;
  label: string;
  type?: "text" | "richtext" | "textarea" | "json" | "number" | "boolean" | "select";
  options?: string[];
};
type Row = Record<string, unknown> & { id: string };

const definitions: Record<Resource, { title: string; fields: Field[]; defaults: Row }> = {
  pages: {
    title: "Content Pages",
    fields: [
      { key: "slug", label: "Slug" },
      { key: "title", label: "Title" },
      { key: "title_en", label: "English title" },
      { key: "body", label: "Body (Nepali)", type: "richtext" },
      { key: "body_en", label: "Body (English)", type: "richtext" },
      { key: "placement", label: "Placement", type: "select", options: ["", "before", "after", "footer", "replace"] },
      { key: "target_path", label: "Public path (for example /news)" },
      { key: "sort_order", label: "Display order", type: "number" },
      { key: "is_published", label: "Published", type: "boolean" },
    ],
    defaults: { id: "", slug: "", title: "", title_en: "", body: "", body_en: "", placement: "", target_path: "", sort_order: 0, is_published: true },
  },
  menus: {
    title: "Navigation Menus",
    fields: [
      { key: "location", label: "Location (header, footer, mobile)" },
      { key: "label", label: "Label" },
      { key: "label_en", label: "English label" },
      { key: "href", label: "Link" },
      { key: "parent_id", label: "Parent item ID" },
      { key: "sort_order", label: "Order", type: "number" },
      { key: "is_active", label: "Active", type: "boolean" },
    ],
    defaults: { id: "", location: "header", label: "", label_en: "", href: "/", parent_id: "", sort_order: 0, is_active: true },
  },
  "homepage-sections": {
    title: "Homepage Sections",
    fields: [
      { key: "section_key", label: "Section key" },
      { key: "title", label: "Title" },
      { key: "title_en", label: "English title" },
      { key: "category_slug", label: "Category slug" },
      { key: "layout", label: "Layout", type: "select", options: ["featured", "grid", "list"] },
      { key: "sort_order", label: "Order", type: "number" },
      { key: "is_active", label: "Active", type: "boolean" },
    ],
    defaults: { id: "", section_key: "", title: "", title_en: "", category_slug: "", layout: "grid", sort_order: 0, is_active: true },
  },
  "live-blogs": {
    title: "Live Blogs",
    fields: [
      { key: "slug", label: "Slug" },
      { key: "title", label: "Title" },
      { key: "title_en", label: "English title" },
      { key: "summary", label: "Summary", type: "textarea" },
      { key: "summary_en", label: "English summary", type: "textarea" },
      { key: "status", label: "Status", type: "select", options: ["DRAFT", "LIVE", "ENDED"] },
    ],
    defaults: { id: "", slug: "", title: "", title_en: "", summary: "", summary_en: "", status: "DRAFT", posts: [] },
  },
  "web-stories": {
    title: "Web Stories",
    fields: [
      { key: "title", label: "Title" },
      { key: "slug", label: "Slug" },
      { key: "category_id", label: "Category ID" },
      { key: "slides", label: "Slides JSON", type: "json" },
      { key: "is_active", label: "Active", type: "boolean" },
    ],
    defaults: { id: "", title: "", slug: "", category_id: "", slides: "[]", is_active: true },
  },
};

function displayName(row: Row) {
  return String(row.title || row.label || row.section_key || row.slug || row.id);
}

function responseError(payload: unknown) {
  if (payload && typeof payload === "object" && "error" in payload) {
    return String((payload as { error: unknown }).error);
  }
  return "Request failed";
}

export function EditorialResourceManager({ resource }: { resource: Resource }) {
  const config = definitions[resource];
  const [rows, setRows] = useState<Row[]>([]);
  const [draft, setDraft] = useState<Row>(config.defaults);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await fetch(`/api/v1/admin/editorial/${resource}`, { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok || payload.success !== true) throw new Error(responseError(payload));
      setRows(payload.data as Row[]);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Unable to load content");
    } finally {
      setLoading(false);
    }
  }, [resource]);

  useEffect(() => { void load(); }, [load]);

  function updateField(key: string, value: unknown) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function edit(row: Row) {
    setDraft({ ...config.defaults, ...row, ...(resource === "web-stories" ? { slides: JSON.stringify(row.slides ?? [], null, 2) } : {}) });
    setMessage("");
  }

  function reset() {
    setDraft(config.defaults);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    const payload = Object.fromEntries(
      Object.entries(draft).filter(([key]) => key !== "id" && key !== "posts"),
    ) as Record<string, unknown>;
    if (resource === "pages") {
      const placement = String(payload.placement ?? "") || null;
      const path = String(payload.target_path ?? "").trim() || null;
      if (!hasValidPlacement(path, placement)) {
        setMessage("Choose a supported public path and placement.");
        return;
      }
      if (!String(payload.body ?? "").trim()) {
        setMessage("Enter the Nepali body before saving.");
        return;
      }
      payload.target_path = path;
      payload.placement = placement;
    }
    if (resource === "live-blogs") {
      const title = String(payload.title ?? "").trim();
      const slug = String(payload.slug ?? "").trim();
      if (!title || title.length > 255) {
        setMessage("Enter a title between 1 and 255 characters.");
        return;
      }
      if (slug.length > 255 || !/^[a-z0-9-]+$/.test(slug)) {
        setMessage("Enter a slug of up to 255 characters using lowercase letters, numbers, and hyphens.");
        return;
      }
      payload.title = title;
      payload.slug = slug;
    }
    if (resource === "web-stories") {
      try {
        payload.slides = JSON.parse(String(payload.slides || "[]"));
      } catch {
        setMessage("Slides must be valid JSON.");
        return;
      }
    }
    for (const key of ["title_en", "body_en", "parent_id", "category_slug", "summary", "summary_en", "label_en"]) {
      if (payload[key] === "") payload[key] = null;
    }
    setBusy(true);
    try {
      const editing = Boolean(draft.id);
      const response = await fetch(
        `/api/v1/admin/editorial/${resource}${editing ? `/${encodeURIComponent(draft.id)}` : ""}`,
        {
          method: editing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const result = await response.json();
      if (!response.ok || result.success !== true) throw new Error(responseError(result));
      setMessage(editing ? "Saved changes." : "Created.");
      reset();
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save content");
    } finally {
      setBusy(false);
    }
  }

  async function remove(row: Row) {
    if (!window.confirm(`Delete ${displayName(row)}?`)) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/v1/admin/editorial/${resource}/${encodeURIComponent(row.id)}`, { method: "DELETE" });
      const payload = await response.json();
      if (!response.ok || payload.success !== true) throw new Error(responseError(payload));
      setMessage("Deleted.");
      if (draft.id === row.id) reset();
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to delete content");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(340px,420px)]">
      <section className="card overflow-x-auto p-4">
        <h2 className="mb-4 text-lg font-semibold">{config.title}</h2>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border text-left text-muted"><th className="p-2">Name</th><th className="p-2">Status</th><th className="p-2">Actions</th></tr></thead>
          <tbody>
            {loadError && (
              <tr>
                <td className="p-6 text-center text-error" colSpan={3} role="alert">
                  {loadError} <button type="button" className="ml-2 underline" disabled={loading} onClick={() => void load()}>Retry loading entries</button>
                </td>
              </tr>
            )}
            {!loadError && loading && rows.length === 0 && <tr><td className="p-6 text-center text-muted" colSpan={3} role="status">Loading entries…</td></tr>}
            {!loadError && !loading && rows.length === 0 && <tr><td className="p-6 text-center text-muted" colSpan={3}>No entries yet.</td></tr>}
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-border/60">
                <td className="max-w-[300px] p-2">
                  <span className="block truncate">{displayName(row)}</span>
                  {resource === "pages" && <span className="block truncate text-xs text-muted">{row.target_path ? `${row.target_path} · ${row.placement}` : `/page/${row.slug}`}</span>}
                </td>
                <td className="p-2">{String(row.is_published ?? row.is_active ?? row.status ?? "")}</td>
                <td className="p-2"><div className="flex gap-2"><button className="btn-secondary" onClick={() => edit(row)}>Edit</button><button className="text-error" disabled={busy} onClick={() => void remove(row)}>Delete</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <form className="card space-y-4 p-4" onSubmit={save}>
        <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">{draft.id ? "Edit entry" : "Add entry"}</h2>{draft.id && <button type="button" className="text-sm text-accent" onClick={reset}>New</button>}</div>
        {resource === "pages" && (
          <p className="text-sm leading-7 text-muted">
            A standalone page opens at /page/your-slug. Add content before or after a public page using its path.
            Choose footer and enter / for a site-wide block. Replace the body of {replacementPaths.join(", ")} with a published entry.
            Unpublish or delete the replacement to restore the original page.
          </p>
        )}
        {config.fields.map((field) => field.type === "richtext" ? (
          <RichEditor key={`${draft.id}-${field.key}`} id={`managed-${field.key}`} label={field.label} value={String(draft[field.key] ?? "")} onChange={(html) => updateField(field.key, html)} />
        ) : (
          <label key={field.key} className="block text-sm font-medium">
            <span>{field.label}</span>
            {field.type === "boolean" ? (
              <input className="ml-3 h-4 w-4 accent-red-700" type="checkbox" checked={Boolean(draft[field.key])} onChange={(event) => updateField(field.key, event.target.checked)} />
            ) : field.type === "textarea" ? (
              <textarea className="input mt-1 min-h-24 w-full" value={String(draft[field.key] ?? "")} onChange={(event) => updateField(field.key, event.target.value)} />
            ) : field.type === "json" ? (
              <textarea className="input mt-1 min-h-32 w-full font-mono text-xs" value={String(draft[field.key] ?? "[]")} onChange={(event) => updateField(field.key, event.target.value)} />
            ) : field.type === "select" ? (
              <select className="input mt-1 w-full" value={String(draft[field.key] ?? "")} onChange={(event) => updateField(field.key, event.target.value)}>{field.options?.map((option) => <option key={option} value={option}>{option || "Standalone page"}</option>)}</select>
            ) : (
              <input className="input mt-1 w-full" type={field.type === "number" ? "number" : "text"} value={String(draft[field.key] ?? "")} onChange={(event) => updateField(field.key, field.type === "number" ? Number(event.target.value) : event.target.value)} />
            )}
          </label>
        ))}
        {message && <p className="text-sm text-muted" role="status">{message}</p>}
        <button className="btn-primary w-full" type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
      </form>

      {resource === "live-blogs" && rows.map((row) => (
        <LiveBlogPostEditor key={`posts-${row.id}`} blog={row} onChanged={load} />
      ))}
    </div>
  );
}

function LiveBlogPostEditor({ blog, onChanged }: { blog: Row; onChanged(): Promise<void> }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const posts = Array.isArray(blog.posts) ? blog.posts as Row[] : [];

  async function addPost(event: FormEvent) {
    event.preventDefault();
    if (!body.trim()) {
      setMessage("Enter the update body.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/v1/admin/editorial/live-blogs/${encodeURIComponent(blog.id)}/posts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim() || null, body }),
      });
      const payload = await response.json();
      if (!response.ok || payload.success !== true) throw new Error(responseError(payload));
      setTitle(""); setBody(""); setMessage("Update added."); await onChanged();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to add update");
    } finally {
      setBusy(false);
    }
  }

  async function removePost(post: Row) {
    const label = String(post.title || post.body).slice(0, 100);
    if (!window.confirm(`Delete this live blog update?\n\n${label}`)) return;

    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/v1/admin/editorial/live-blogs/${encodeURIComponent(blog.id)}/posts/${encodeURIComponent(post.id)}`, { method: "DELETE" });
      const payload = await response.json();
      if (!response.ok || payload.success !== true) throw new Error(responseError(payload));
      setMessage("Update deleted.");
      await onChanged();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to delete update");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card space-y-3 p-4 xl:col-span-2">
      <h3 className="font-semibold">Updates: {displayName(blog)}</h3>
      <form className="grid gap-3 md:grid-cols-[1fr_2fr_auto]" onSubmit={addPost}>
        <label className="grid gap-1 text-sm">
          Update title (optional)
          <input className="input" maxLength={255} value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label className="grid gap-1 text-sm">
          Update body
          <textarea className="input min-h-20" required value={body} onChange={(event) => setBody(event.target.value)} />
        </label>
        <button className="btn-primary self-start" disabled={busy}>Add update</button>
      </form>
      {message && <p className="text-sm text-muted" role="status">{message}</p>}
      {posts.length > 0 && <ul className="space-y-2 text-sm">{posts.map((post) => <li key={post.id} className="flex items-start justify-between gap-4 border-t border-border pt-2"><span>{String(post.title || post.body).slice(0, 180)}</span><button type="button" className="text-error" disabled={busy} onClick={() => void removePost(post)}>Delete</button></li>)}</ul>}
    </section>
  );
}
