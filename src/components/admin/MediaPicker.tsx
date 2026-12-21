"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { isEditorialUrl } from "@/lib/editor-media";
import { mediaUploadError, uploadMediaFile } from "@/lib/upload-media-client";

type ImageAsset = { id?: string; url: string; alt_text?: string | null; original_name?: string };

export function MediaPicker({ onSelect, buttonText = "Media library" }: {
  onSelect: (asset: ImageAsset) => void;
  buttonText?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [assets, setAssets] = useState<ImageAsset[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page), pageSize: "18", mime_type: "image/" });
    if (query) params.set("search", query);
    setLoading(true);
    setError("");
    fetch(`/api/v1/media?${params}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok || !body.success) throw new Error("Unable to load the media library.");
        setAssets((body.data.data as ImageAsset[]).filter((asset) => isEditorialUrl(asset.url)));
        setTotalPages(body.data.totalPages);
      })
      .catch(() => { if (!controller.signal.aborted) setError("Unable to load the media library. Try searching again."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [open, page, query]);

  function close() {
    dialog.current?.close();
    setOpen(false);
    trigger.current?.focus();
  }

  function choose(asset: ImageAsset) {
    close();
    onSelect(asset);
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const result = await uploadMediaFile(file);
      choose({ url: result.url, original_name: file.name });
    } catch (cause) {
      setError(mediaUploadError(cause, "Unable to upload this image."));
    } finally {
      input.value = "";
      setUploading(false);
    }
  }

  return (
    <>
      <button type="button" ref={trigger} className="editor-tool" onClick={() => { dialog.current?.showModal(); setOpen(true); }}>
        {buttonText}
      </button>
      <dialog ref={dialog} onClose={() => setOpen(false)} onCancel={(event) => { event.preventDefault(); if (!uploading) close(); }} aria-label="Image library" className="editor-media-dialog">
        {open && <div className="grid gap-4 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Image library</h2>
            <button type="button" className="editor-tool" disabled={uploading} onClick={close}>Close</button>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <label className="grid min-w-0 flex-1 gap-1 text-sm font-semibold">Search images
              <input type="search" className="site-field" value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                setPage(1);
                setQuery(search.trim());
              }} />
            </label>
            <button type="button" className="editor-tool" onClick={() => { setPage(1); setQuery(search.trim()); }}>Search</button>
          </div>
          <label className="grid gap-1 text-sm font-semibold">Upload an image
            <input type="file" accept="image/*" disabled={uploading} className="max-w-full text-sm" onChange={upload} />
          </label>
          {uploading && <p role="status">Uploading image…</p>}
          {error && <p role="alert" className="text-error">{error}</p>}
          {loading ? <p role="status">Loading images…</p> : assets.length > 0 ? (
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {assets.map((asset) => (
                <li key={asset.id ?? asset.url} className="min-w-0">
                  <button type="button" disabled={uploading} className="editorial-card block w-full overflow-hidden text-left" onClick={() => choose(asset)}>
                    <span className="relative block aspect-[4/3] bg-surface-alt">
                      <ImageWithFallback src={asset.url} alt="" fill className="object-cover" sizes="(max-width: 640px) 40vw, 200px" />
                    </span>
                    <span className="block truncate p-2 text-sm">{asset.original_name || asset.alt_text || "Select image"}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : !error && <p>No images found. Upload a file or use another search term.</p>}
          {totalPages > 1 && <nav aria-label="Image library pages" className="flex flex-wrap items-center gap-3">
            <button type="button" className="editor-tool" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="text-sm">{page} / {totalPages}</span>
            <button type="button" className="editor-tool" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </nav>}
        </div>}
      </dialog>
    </>
  );
}
