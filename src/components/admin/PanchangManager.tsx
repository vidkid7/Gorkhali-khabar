"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

type Entry = {
  id: string; bs_year: number; bs_month: number; bs_day: number; ad_date: string;
  tithi: string | null; nakshatra: string | null; yoga: string | null; karana: string | null;
  sunrise: string | null; sunset: string | null; moonrise: string | null; rahukaal: string | null;
};
const empty = { bs_year: "", bs_month: "", bs_day: "", ad_date: "", tithi: "", nakshatra: "", yoga: "", karana: "", sunrise: "", sunset: "", moonrise: "", rahukaal: "" };

export function PanchangManager() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [draft, setDraft] = useState({ ...empty, id: "" });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const response = await fetch("/api/v1/admin/panchang", { cache: "no-store" });
    const result = await response.json();
    if (response.ok && result.success) setEntries(result.data);
    else setMessage(result.error || "Unable to load panchang.");
  }, []);
  useEffect(() => { void load(); }, [load]);

  function edit(entry: Entry) {
    setDraft({
      id: entry.id, bs_year: String(entry.bs_year), bs_month: String(entry.bs_month), bs_day: String(entry.bs_day),
      ad_date: entry.ad_date.slice(0, 10), tithi: entry.tithi ?? "", nakshatra: entry.nakshatra ?? "", yoga: entry.yoga ?? "", karana: entry.karana ?? "",
      sunrise: entry.sunrise ?? "", sunset: entry.sunset ?? "", moonrise: entry.moonrise ?? "", rahukaal: entry.rahukaal ?? "",
    });
  }

  async function save(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const payload = { ...draft, bs_year: Number(draft.bs_year), bs_month: Number(draft.bs_month), bs_day: Number(draft.bs_day) };
      delete (payload as Partial<typeof payload>).id;
      const editing = Boolean(draft.id);
      const response = await fetch(
        editing ? `/api/v1/admin/panchang/${encodeURIComponent(draft.id)}` : "/api/v1/admin/panchang",
        {
          method: editing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Unable to save panchang.");
      setDraft({ ...empty, id: "" }); setMessage(editing ? "Panchang updated." : "Panchang saved."); await load();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to save panchang."); }
    finally { setBusy(false); }
  }

  async function remove(entry: Entry) {
    if (!window.confirm(`Delete ${entry.bs_year}/${entry.bs_month}/${entry.bs_day}?`)) return;
    const response = await fetch(`/api/v1/admin/panchang/${encodeURIComponent(entry.id)}`, { method: "DELETE" });
    const result = await response.json();
    if (response.ok && result.success) { setMessage("Entry deleted."); await load(); } else setMessage(result.error || "Unable to delete entry.");
  }

  const textFields = ["tithi", "nakshatra", "yoga", "karana", "sunrise", "sunset", "moonrise", "rahukaal"] as const;
  return <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
    <section className="card overflow-x-auto p-4"><h2 className="mb-4 text-lg font-semibold">Calendar entries</h2>
      <table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-muted"><th className="p-2">Bikram Sambat</th><th className="p-2">AD date</th><th className="p-2">Tithi</th><th className="p-2">Actions</th></tr></thead>
        <tbody>{entries.map((entry) => <tr key={entry.id} className="border-b border-border/60"><td className="p-2">{entry.bs_year}/{entry.bs_month}/{entry.bs_day}</td><td className="p-2">{entry.ad_date.slice(0, 10)}</td><td className="p-2">{entry.tithi || "—"}</td><td className="p-2"><div className="flex gap-3"><button className="text-accent" onClick={() => edit(entry)}>Edit</button><button className="text-error" onClick={() => void remove(entry)}>Delete</button></div></td></tr>)}
          {entries.length === 0 && <tr><td className="p-6 text-center text-muted" colSpan={4}>No entries yet.</td></tr>}</tbody></table>
    </section>
    <form className="card space-y-3 p-4" onSubmit={save}><h2 className="text-lg font-semibold">{draft.id ? "Edit entry" : "Add entry"}</h2>
      <div className="grid grid-cols-3 gap-2">{(["bs_year", "bs_month", "bs_day"] as const).map((key) => <label className="text-xs" key={key}>{key.replace("bs_", "BS ")}<input className="input mt-1 w-full" type="number" required min={key === "bs_year" ? 1900 : 1} max={key === "bs_year" ? 2200 : key === "bs_month" ? 12 : 32} value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} /></label>)}</div>
      <label className="block text-sm">AD date<input className="input mt-1 w-full" type="date" required value={draft.ad_date} onChange={(event) => setDraft({ ...draft, ad_date: event.target.value })} /></label>
      {textFields.map((key) => <label className="block text-sm" key={key}>{key}<input className="input mt-1 w-full" maxLength={255} value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} /></label>)}
      {message && <p className="text-sm text-muted" role="status">{message}</p>}<button className="btn-primary w-full" disabled={busy}>{busy ? "Saving…" : "Save entry"}</button>
      {draft.id && <button type="button" className="btn-secondary w-full" onClick={() => setDraft({ ...empty, id: "" })}>New entry</button>}
    </form>
  </div>;
}
