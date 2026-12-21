import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EditorialResourceManager } from "@/components/admin/EditorialResourceManager";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("admin editorial resource loading", () => {
  it("shows a loading state instead of a false empty state while entries are being fetched", async () => {
    let finishRequest!: (response: Response) => void;
    const pendingResponse = new Promise<Response>((resolve) => {
      finishRequest = resolve;
    });
    vi.stubGlobal("fetch", vi.fn(() => pendingResponse));

    render(<EditorialResourceManager resource="live-blogs" />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading entries…");
    expect(screen.queryByText("No entries yet.")).not.toBeInTheDocument();

    finishRequest(new Response(JSON.stringify({ success: true, data: [] }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }));

    expect(await screen.findByText("No entries yet.")).toBeInTheDocument();
  });

  it("shows a retryable error instead of claiming the list is empty when loading fails", async () => {
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new TypeError("API unavailable"))
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: true, data: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }));
    vi.stubGlobal("fetch", fetchMock);

    render(<EditorialResourceManager resource="live-blogs" />);

    expect(await screen.findByRole("alert")).toHaveTextContent("API unavailable");
    expect(screen.queryByText("No entries yet.")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Retry loading entries" }));

    expect(await screen.findByText("No entries yet.")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("admin live blog form", () => {
  it("rejects a blank title and an invalid slug without writing", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => Response.json({ success: true, data: [] }));
    vi.stubGlobal("fetch", fetchMock);
    render(<EditorialResourceManager resource="live-blogs" />);
    await screen.findByText("No entries yet.");

    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("status")).toHaveTextContent("Enter a title");

    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "स्थानीय समाचार" } });
    fireEvent.change(screen.getByLabelText("Slug"), { target: { value: "Invalid Slug" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("status")).toHaveTextContent("Enter a slug");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each(["DRAFT", "LIVE", "ENDED"])("submits filled fields with status %s", async (status) => {
    const fetchMock = vi.fn().mockImplementation(async () => Response.json({ success: true, data: [] }));
    vi.stubGlobal("fetch", fetchMock);
    render(<EditorialResourceManager resource="live-blogs" />);
    await screen.findByText("No entries yet.");

    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "  स्थानीय समाचार & अपडेट  " } });
    fireEvent.change(screen.getByLabelText("Slug"), { target: { value: "qa-local-news" } });
    fireEvent.change(screen.getByLabelText("English summary"), { target: { value: "Updates & context" } });
    fireEvent.change(screen.getByLabelText("Status"), { target: { value: status } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Created.")).toBeInTheDocument();
    const request = fetchMock.mock.calls.find(([, options]) => options.method === "POST");
    expect(request?.[0]).toBe("/api/v1/admin/editorial/live-blogs");
    expect(JSON.parse(request?.[1].body)).toMatchObject({
      title: "स्थानीय समाचार & अपडेट",
      slug: "qa-local-news",
      summary_en: "Updates & context",
      status,
    });
  });

  it("labels the update fields and rejects whitespace-only update text", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => Response.json({
      success: true,
      data: [{ id: "blog-1", title: "QA blog", status: "DRAFT", posts: [] }],
    }));
    vi.stubGlobal("fetch", fetchMock);
    render(<EditorialResourceManager resource="live-blogs" />);

    const body = await screen.findByLabelText("Update body");
    expect(screen.getByLabelText("Update title (optional)")).toHaveAttribute("maxlength", "255");
    fireEvent.change(body, { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Add update" }));
    expect(screen.getByText("Enter the update body.")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
