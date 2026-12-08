"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

type Team = { id: string; name: string; name_en: string | null; logo: string | null; _count?: { home_matches: number; away_matches: number } };
const empty = { name: "", name_en: "", logo: "" };

export function TeamManager() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [draft, setDraft] = useState({ ...empty, id: "" });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch("/api/v1/sports/teams", { cache: "no-store" });
    const result = await response.json();
    if (response.ok && result.success) setTeams(result.data);
    else setMessage(result.error || "Unable to load teams.");
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const editing = Boolean(draft.id);
      const response = await fetch(`/api/v1/sports/teams${editing ? `/${encodeURIComponent(draft.id)}` : ""}`, {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: draft.name, name_en: draft.name_en || null, logo: draft.logo || null }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Unable to save team.");
      setDraft({ ...empty, id: "" });
      setMessage(editing ? "Team updated." : "Team created.");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save team.");
    } finally { setBusy(false); }
  }

  async function remove(team: Team) {
    if (!window.confirm(`Delete ${team.name}?`)) return;
    const response = await fetch(`/api/v1/sports/teams/${encodeURIComponent(team.id)}`, { method: "DELETE" });
    const result = await response.json();
    if (response.ok && result.success) { setMessage("Team deleted."); await load(); }
    else setMessage(result.error || "Unable to delete team.");
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <section className="card overflow-x-auto p-4">
        <h2 className="mb-4 text-lg font-semibold">Teams</h2>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border text-left text-muted"><th className="p-2">Name</th><th className="p-2">Matches</th><th className="p-2">Actions</th></tr></thead>
          <tbody>{teams.map((team) => <tr key={team.id} className="border-b border-border/60">
            <td className="p-2">{team.name}{team.name_en && <span className="ml-2 text-muted">{team.name_en}</span>}</td>
            <td className="p-2">{(team._count?.home_matches ?? 0) + (team._count?.away_matches ?? 0)}</td>
            <td className="p-2"><div className="flex gap-3"><button className="text-accent" onClick={() => setDraft({ id: team.id, name: team.name, name_en: team.name_en ?? "", logo: team.logo ?? "" })}>Edit</button><button className="text-error" onClick={() => void remove(team)}>Delete</button></div></td>
          </tr>)}{teams.length === 0 && <tr><td className="p-6 text-center text-muted" colSpan={3}>No teams yet.</td></tr>}</tbody>
        </table>
      </section>
      <form className="card space-y-4 p-4" onSubmit={save}>
        <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">{draft.id ? "Edit team" : "Add team"}</h2>{draft.id && <button type="button" className="text-sm text-accent" onClick={() => setDraft({ ...empty, id: "" })}>New</button>}</div>
        <label className="block text-sm">Name<input className="input mt-1 w-full" required maxLength={120} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></label>
        <label className="block text-sm">English name<input className="input mt-1 w-full" maxLength={120} value={draft.name_en} onChange={(event) => setDraft({ ...draft, name_en: event.target.value })} /></label>
        <label className="block text-sm">Logo URL<input className="input mt-1 w-full" maxLength={500} value={draft.logo} onChange={(event) => setDraft({ ...draft, logo: event.target.value })} /></label>
        {message && <p className="text-sm text-muted" role="status">{message}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Saving…" : "Save team"}</button>
      </form>
    </div>
  );
}
