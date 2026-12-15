import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AdminMediaPage from "@/app/admin/media/page";

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => <div role="img" aria-label={alt} data-src={src} />,
}));

const mediaFile = {
  id: "media-1",
  filename: "placeholder.svg",
  original_name: "placeholder.svg",
  mime_type: "image/svg+xml",
  size: 0,
  url: "https://example.com/placeholder.svg",
  created_at: "2026-12-14T00:00:00.000Z",
};

function response(files: typeof mediaFile[]) {
  return {
    ok: true,
    json: async () => ({
      success: true,
      data: { data: files, total: files.length, page: 1, pageSize: 20, totalPages: 1 },
    }),
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("admin media search", () => {
  it("waits for Search instead of fetching on each keystroke", async () => {
    const fetchMock = vi.fn().mockResolvedValue(response([mediaFile]));
    vi.stubGlobal("fetch", fetchMock);

    render(<AdminMediaPage />);
    expect(await screen.findByText("placeholder.svg")).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("Search files..."), {
      target: { value: "missing-file" },
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(fetchMock).toHaveBeenLastCalledWith("/api/v1/media?page=1&pageSize=20&search=missing-file");
  });

  it("ignores an older response that arrives after a newer search", async () => {
    let resolveInitial!: (result: ReturnType<typeof response>) => void;
    const initialRequest = new Promise<ReturnType<typeof response>>((resolve) => {
      resolveInitial = resolve;
    });
    const fetchMock = vi.fn()
      .mockReturnValueOnce(initialRequest)
      .mockResolvedValueOnce(response([]));
    vi.stubGlobal("fetch", fetchMock);

    render(<AdminMediaPage />);
    fireEvent.change(screen.getByPlaceholderText("Search files..."), {
      target: { value: "missing-file" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    expect(await screen.findByText("No media files found")).toBeInTheDocument();
    resolveInitial(response([mediaFile]));

    await waitFor(() => expect(screen.queryByText("placeholder.svg")).not.toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
