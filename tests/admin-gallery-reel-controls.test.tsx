import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AdminGalleriesPage from "@/app/admin/galleries/page";
import AdminReelsPage from "@/app/admin/reels/page";
import { uploadMediaFile } from "@/lib/upload-media-client";

vi.mock("@/lib/upload-media-client", () => ({
  uploadMediaFile: vi.fn(),
  mediaUploadError: (_error: unknown, fallback: string) => fallback,
}));

const videoUrl = "https://example.test/qa.mp4";
const imageUrl = "https://example.test/qa.png";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function mockMediaApi(resource: string) {
  const url = `/api/v1/${resource}`;
  let row: Record<string, unknown> | undefined;
  const fetchMock = vi.fn(async (path: string, request?: RequestInit) => {
    if (path === `${url}?pageSize=50&includeInactive=true`) {
      return Response.json({ success: true, data: { data: row ? [row] : [] } });
    }
    if (path === url && request?.method === "POST") {
      row = {
        ...JSON.parse(String(request.body)), id: "qa-row", is_active: true, view_count: 0,
        created_at: "2026-12-21T00:00:00.000Z",
      };
    } else if (path === `${url}/qa-row` && request?.method === "PUT") {
      row = { ...row, ...JSON.parse(String(request.body)) };
    } else if (path === `${url}/qa-row` && request?.method === "DELETE") {
      row = undefined;
    } else {
      throw new Error(`Unexpected request: ${path}`);
    }
    return Response.json({ success: true, data: row });
  });
  vi.stubGlobal("fetch", fetchMock);
  return { fetchMock, url };
}

describe("admin galleries and reels controls", () => {
  it.each([
    { name: "Gallery", resource: "galleries", Page: AdminGalleriesPage },
    { name: "Reel", resource: "reels", Page: AdminReelsPage },
  ])("creates, cancels an edit, saves inactive status, and confirms deletion for a $name", async ({ name, resource, Page }) => {
    const { fetchMock, url } = mockMediaApi(resource);
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    const { container } = render(<Page />);
    const title = `QA ${name}`;
    const video = name === "Reel";
    const file = new File(["qa"], video ? "qa.mp4" : "qa.png", { type: video ? "video/mp4" : "image/png" });
    const uploadedUrl = video ? videoUrl : imageUrl;
    vi.mocked(uploadMediaFile).mockResolvedValueOnce({ url: uploadedUrl });
    const picker = container.querySelector<HTMLInputElement>(`input[type=file][accept^="${video ? "video/" : "image/"}"]`)!;
    const openPicker = vi.spyOn(picker, "click");

    fireEvent.change(screen.getByPlaceholderText("Title"), { target: { value: title } });
    fireEvent.change(screen.getByPlaceholderText("Slug"), { target: { value: "qa-content" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Upload" })[0]);
    expect(openPicker).toHaveBeenCalledOnce();
    fireEvent.change(picker, { target: { files: [file] } });
    await screen.findByDisplayValue(uploadedUrl);
    expect(uploadMediaFile).toHaveBeenCalledWith(file, title);
    fireEvent.click(screen.getByRole("button", { name: `Create ${name}` }));
    const created = await screen.findByRole("row", { name: new RegExp(title) });
    expect(fetchMock).toHaveBeenCalledWith(url, expect.objectContaining({
      method: "POST", body: expect.stringContaining(uploadedUrl),
    }));

    fireEvent.click(within(created).getByRole("button", { name: "Edit" }));
    fireEvent.change(within(created).getByDisplayValue(title), { target: { value: "Canceled title" } });
    fireEvent.click(within(created).getByRole("button", { name: "Cancel" }));
    expect(within(created).getByText(title)).toBeVisible();
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === "PUT")).toBe(false);

    fireEvent.click(within(created).getByRole("button", { name: "Edit" }));
    fireEvent.change(within(created).getByDisplayValue(title), { target: { value: `${title} updated` } });
    fireEvent.change(within(created).getByRole("combobox"), { target: { value: "false" } });
    fireEvent.click(within(created).getByRole("button", { name: "Save" }));
    const updated = await screen.findByRole("row", { name: new RegExp(`${title} updated.*Inactive`) });
    expect(fetchMock).toHaveBeenCalledWith(`${url}/qa-row`, expect.objectContaining({
      method: "PUT", body: expect.stringContaining('"is_active":false'),
    }));
    fireEvent.click(within(updated).getByRole("button", { name: "Delete" }));
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === "DELETE")).toBe(false);
    fireEvent.click(within(updated).getByRole("button", { name: "Delete" }));
    expect(await screen.findByText(`No ${resource} yet`)).toBeVisible();
    expect(confirm).toHaveBeenCalledTimes(2);
  });
});
