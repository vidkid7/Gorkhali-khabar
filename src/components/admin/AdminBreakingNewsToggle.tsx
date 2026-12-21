"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAdminRole } from "@/components/admin/AdminRoleProvider";

interface Props {
  id: string;
  isActive: boolean;
  title?: string;
  articleId?: string | null;
  expiresAt?: string | null;
}

export function AdminBreakingNewsToggle({ id, isActive, title = "", articleId = null, expiresAt = null }: Props) {
  const router = useRouter();
  const role = useAdminRole();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editArticleId, setEditArticleId] = useState("");
  const [editExpiresAt, setEditExpiresAt] = useState("");

  function openEditor() {
    setEditTitle(title);
    setEditArticleId(articleId ?? "");
    setEditExpiresAt(expiresAt?.slice(0, 16) ?? "");
    setMessage("");
    setEditing(true);
  }

  async function toggle() {
    setLoading(true);
    setMessage("");
    try {
      const res = await fetch(`/api/v1/admin/breaking-news/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !isActive }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        router.refresh();
      } else {
        setMessage(data.error || "Unable to update breaking news status.");
      }
    } catch {
      setMessage("Network error while updating breaking news status.");
    } finally {
      setLoading(false);
    }
  }

  async function save() {
    setLoading(true);
    setMessage("");
    try {
      const res = await fetch(`/api/v1/admin/breaking-news/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          article_id: editArticleId || null,
          expires_at: editExpiresAt ? new Date(editExpiresAt).toISOString() : null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setEditing(false);
        router.refresh();
      } else {
        setMessage(data.error || "Unable to save breaking news.");
      }
    } catch {
      setMessage("Network error while saving breaking news.");
    } finally {
      setLoading(false);
    }
  }

  async function remove() {
    if (!confirm("Delete this breaking news item?")) return;
    setLoading(true);
    setMessage("");
    try {
      const res = await fetch(`/api/v1/admin/breaking-news/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) router.refresh();
      else setMessage(data.error || "Unable to delete breaking news.");
    } catch {
      setMessage("Network error while deleting breaking news.");
    } finally {
      setLoading(false);
    }
  }

  if (editing) {
    return (
      <div className="min-w-[260px] space-y-2">
        {message && <p role="alert" className="text-xs text-red-700">{message}</p>}
        <input
          aria-label="Title"
          value={editTitle}
          onChange={(e) => setEditTitle(e.target.value)}
          className="input"
          placeholder="Title"
        />
        <input
          aria-label="Article ID"
          value={editArticleId}
          onChange={(e) => setEditArticleId(e.target.value)}
          className="input"
          placeholder="Article ID"
        />
        <input
          aria-label="Expires At"
          type="datetime-local"
          value={editExpiresAt}
          onChange={(e) => setEditExpiresAt(e.target.value)}
          className="input"
        />
        <div className="flex gap-2">
          <button type="button" onClick={save} disabled={loading || !editTitle.trim()} className="btn-primary btn-sm">
            Save
          </button>
          <button type="button" onClick={() => setEditing(false)} className="btn-secondary btn-sm">
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {message && <p role="alert" className="text-xs text-red-700">{message}</p>}
      <div className="flex flex-wrap gap-2">
      <button
        onClick={toggle}
        disabled={loading}
        className="px-2 py-1 text-xs rounded font-medium"
        style={{
          background: isActive ? "#dc2626" : "#16a34a",
          color: "#fff",
          opacity: loading ? 0.6 : 1,
        }}
      >
        {loading ? "..." : isActive ? "Deactivate" : "Activate"}
      </button>
      <button type="button" onClick={openEditor} className="btn-secondary btn-sm">
        Edit
      </button>
      {role === "ADMIN" && (
        <button type="button" onClick={remove} disabled={loading} className="btn-danger btn-sm">
          Delete
        </button>
      )}
      </div>
    </div>
  );
}
