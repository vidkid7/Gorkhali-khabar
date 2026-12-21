"use client";

import { useEffect, useRef, useState } from "react";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { MediaPicker } from "@/components/admin/MediaPicker";

type Photo = { key: string; url: string; caption: string; caption_en: string };

export function GalleryPhotoEditor({ id, title, onClose, onSaved }: {
  id: string; title: string; onClose: () => void; onSaved: () => void;
}) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [cover, setCover] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const nextKey = useRef(0);
  const endpoint = `/api/v1/galleries/${encodeURIComponent(id)}`;

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${endpoint}?manage=true`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok || !payload.success) throw new Error("Couldn't load the gallery photos.");
        if (controller.signal.aborted) return;
        setCover(payload.data.cover_image ?? "");
        setPhotos(payload.data.images.map((photo: { id: string; url: string; caption: string | null; caption_en: string | null }) => ({
          key: photo.id, url: photo.url, caption: photo.caption ?? "", caption_en: photo.caption_en ?? "",
        })));
        setLoading(false);
      }).catch(() => {
        if (!controller.signal.aborted) setError("Couldn't load the gallery photos. Close and reopen the editor to try again.");
      });
    return () => controller.abort();
  }, [endpoint]);

  function updatePhoto(key: string, fields: Partial<Omit<Photo, "key">>) {
    setPhotos((current) => current.map((photo) => photo.key === key ? { ...photo, ...fields } : photo));
  }

  function movePhoto(index: number, offset: number) {
    setPhotos((current) => {
      const moved = [...current];
      [moved[index], moved[index + offset]] = [moved[index + offset], moved[index]];
      return moved;
    });
  }

  async function save() {
    setSaving(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cover_image: cover || null,
          images: photos.map(({ url, caption, caption_en }, sort_order) => ({ url, caption, caption_en, sort_order })),
        }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || "Couldn't save gallery photos.");
      onSaved();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Couldn't save gallery photos.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card space-y-4 p-4" aria-labelledby="gallery-photos-title">
      <h2 id="gallery-photos-title" className="text-xl font-bold">Photos for {title}</h2>
      {error && <p role="alert" className="text-error">{error}</p>}
      {loading && !error && <p role="status">Loading gallery photos…</p>}
      {!loading && <fieldset disabled={saving} className="space-y-4">
        <div className="flex flex-wrap items-end gap-2">
          <label className="grid min-w-0 flex-1 gap-1 text-sm font-semibold">Gallery cover URL
            <input className="site-field" value={cover} onChange={(event) => setCover(event.target.value)} />
          </label>
          <MediaPicker buttonText="Choose cover" onSelect={(asset) => setCover(asset.url)} />
          {cover && <button type="button" className="editor-tool" onClick={() => setCover("")}>Remove cover</button>}
        </div>
        <ol className="space-y-3">
          {photos.map((photo, index) => (
            <li key={photo.key} className="grid gap-3 rounded-md border border-border p-3 sm:grid-cols-[minmax(7rem,10rem)_minmax(0,1fr)]">
              <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-surface-alt"><ImageWithFallback src={photo.url} alt="" fill className="object-cover" sizes="160px" /></div>
              <div className="grid gap-2">
                <label className="grid gap-1 text-sm">Photo {index + 1} caption (Nepali)
                  <input className="site-field" maxLength={2000} value={photo.caption} onChange={(event) => updatePhoto(photo.key, { caption: event.target.value })} />
                </label>
                <label className="grid gap-1 text-sm">Photo {index + 1} caption (English)
                  <input className="site-field" maxLength={2000} value={photo.caption_en} onChange={(event) => updatePhoto(photo.key, { caption_en: event.target.value })} />
                </label>
                <div className="flex flex-wrap gap-2">
                  <MediaPicker buttonText="Replace photo" onSelect={(asset) => updatePhoto(photo.key, { url: asset.url })} />
                  <button type="button" className="editor-tool" disabled={!index} onClick={() => movePhoto(index, -1)}>Move up</button>
                  <button type="button" className="editor-tool" disabled={index === photos.length - 1} onClick={() => movePhoto(index, 1)}>Move down</button>
                  <button type="button" className="editor-tool text-error" onClick={() => setPhotos((current) => current.filter(({ key }) => key !== photo.key))}>Remove photo</button>
                </div>
              </div>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-2">
          <MediaPicker buttonText="Add gallery photo" onSelect={(asset) => {
            const photo = { key: `new-${nextKey.current++}`, url: asset.url, caption: "", caption_en: "" };
            setPhotos((current) => [...current, photo]);
          }} />
          <button type="button" className="btn-primary" onClick={save}>{saving ? "Saving…" : "Save gallery photos"}</button>
        </div>
      </fieldset>}
      <button type="button" className="editor-tool" disabled={saving} onClick={onClose}>Cancel photo edit</button>
    </section>
  );
}
