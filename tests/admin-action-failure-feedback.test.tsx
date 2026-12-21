import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminUserRoleSelect } from "@/components/admin/AdminUserRoleSelect";
import { AdminCommentActions } from "@/components/admin/AdminCommentActions";
import AdminSettingsPage from "@/app/admin/settings/page";

const { refresh } = vi.hoisted(() => ({ refresh: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh }),
}));

vi.mock("next/image", () => ({ default: "img" }));

describe("admin action failure feedback", () => {
  beforeEach(() => {
    refresh.mockReset();
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows API errors when a role update returns a non-OK response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: "Role changes are disabled." }),
    }));

    render(<AdminUserRoleSelect userId="user-1" currentRole="READER" isSelf={false} />);
    fireEvent.change(screen.getByRole("combobox", { name: "User role" }), { target: { value: "AUTHOR" } });

    expect(await screen.findByRole("alert")).toHaveTextContent("Role changes are disabled.");
    expect(refresh).not.toHaveBeenCalled();
  });

  it("shows a network error when comment moderation cannot reach the API", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    render(<AdminCommentActions commentId="comment-1" currentStatus="PENDING" />);
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Network error while updating comment status."));
    expect(refresh).not.toHaveBeenCalled();
  });

  it("keeps settings unsavable until the initial settings request succeeds", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    render(<AdminSettingsPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Network error while loading settings.");
    expect(screen.queryByRole("button", { name: "Save Settings" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry loading settings" })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("shows a retryable timeout when the initial settings request stalls", async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn((_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener(
            "abort",
            () => reject(new DOMException("Aborted", "AbortError")),
            { once: true },
          );
        }),
      ),
    );

    try {
      render(<AdminSettingsPage />);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(15_000);
      });

      expect(screen.getByRole("alert")).toHaveTextContent("Settings request timed out. Please retry.");
      expect(screen.getByRole("button", { name: "Retry loading settings" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Save Settings" })).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});
