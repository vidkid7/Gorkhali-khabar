type DirectUpload = {
  mode: "cloudinary";
  url: string;
  fields: Record<string, string>;
  token: string;
};

type UploadTarget = DirectUpload | { mode: "local" };
type MediaResult = { url: string };

async function readApiData<T>(response: Response): Promise<T> {
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.success !== true || !result.data) {
    throw new Error(typeof result?.error === "string" ? result.error : "Media upload failed. Please try again.");
  }
  return result.data as T;
}

function jsonRequest(method: "POST" | "PUT", data: object): RequestInit {
  return { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) };
}

export async function uploadMediaFile(file: File, altText = ""): Promise<MediaResult> {
  const target = await readApiData<UploadTarget>(await fetch("/api/v1/media/upload", jsonRequest("POST", {
    name: file.name,
    mimeType: file.type,
    size: file.size,
    altText,
  })));
  const form = new FormData();
  if (target.mode === "local") {
    form.append("file", file);
    if (altText) form.append("alt_text", altText);
    return readApiData(await fetch("/api/v1/media", { method: "POST", body: form }));
  }

  for (const [key, value] of Object.entries(target.fields)) form.append(key, value);
  form.append("file", file);
  const uploaded = await fetch(target.url, {
    method: "POST",
    body: form,
    credentials: "omit",
    redirect: "error",
  });
  if (!uploaded.ok) {
    throw new Error(uploaded.status === 413
      ? "Cloudinary rejected this file because it exceeds the storage plan limit."
      : "Cloudinary did not accept the file. Check the file type and try again.");
  }

  const confirm = () => fetch("/api/v1/media/upload", jsonRequest("PUT", { token: target.token }));
  const response = await confirm();
  // A retry reuses the signed asset id and never sends the file a second time.
  return readApiData(response.status === 409 || response.status === 502 ? await confirm() : response);
}

export function mediaUploadError(error: unknown, fallback: string) {
  return error instanceof Error && error.message !== "Failed to fetch" ? error.message : fallback;
}
