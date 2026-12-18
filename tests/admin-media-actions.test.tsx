import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AdminMediaPage from "@/app/admin/media/page";
import { AdminRoleProvider } from "@/components/admin/AdminRoleProvider";

vi.mock("@/components/ui/ImageWithFallback", () => ({
  ImageWithFallback: ({ alt }: { alt: string }) => <div role="img" aria-label={alt} />,
}));

const mediaFile = {
  id: "media-1",
  filename: "sample.png",
  original_name: "sample.png",
  mime_type: "image/png",
  size: 1024,
  url: "https://example.com/sample.png",
  alt_text: "Old alt text",
  created_at: "2026-12-01T00:00:00.000Z",
};

function mediaListResponse(file = mediaFile) {
  return new Response(JSON.stringify({
    success: true,
    data: { data: [file], total: 1, page: 1, pageSize: 20, totalPages: 1 },
  }), { status: 200, headers: { "Content-Type": "application/json" } });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("admin media alt-text actions", () => {
  it("provides accessible Save and Cancel actions and saves alt text", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(mediaListResponse())
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }))
      .mockResolvedValue(mediaListResponse({ ...mediaFile, alt_text: "Updated alt text" }));
    vi.stubGlobal("fetch", fetchMock);

    render(<AdminMediaPage />);

    fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
    const input = screen.getByRole("textbox", { name: "Alt text" });
    expect(input).toHaveValue("Old alt text");
    fireEvent.change(input, { target: { value: "Updated alt text" } });
    fireEvent.click(screen.getByRole("button", { name: "Save alt text" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith("/api/v1/media/media-1", expect.objectContaining({
        method: "PUT",
        body: JSON.stringify({ alt_text: "Updated alt text" }),
      }));
    });
    expect(await screen.findByText("Alt text updated!")).toBeInTheDocument();
  });

  it("cancels alt-text editing without sending a write", async () => {
    const fetchMock = vi.fn().mockResolvedValue(mediaListResponse());
    vi.stubGlobal("fetch", fetchMock);

    render(<AdminMediaPage />);

    fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
    expect(screen.getByRole("textbox", { name: "Alt text" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel alt text editing" }));

    expect(screen.queryByRole("textbox", { name: "Alt text" })).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not render the ADMIN-only delete action for an AUTHOR", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mediaListResponse()));

    render(
      <AdminRoleProvider role="AUTHOR">
        <AdminMediaPage />
      </AdminRoleProvider>,
    );

    expect(await screen.findByText("sample.png")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Del" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
  });
});
