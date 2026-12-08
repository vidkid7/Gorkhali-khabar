import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { AdminThemeProvider } from "@/components/admin/AdminThemeProvider";

describe("admin theme provider", () => {
  beforeEach(() => {
    const values = new Map<string, string>();
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
        removeItem: (key: string) => values.delete(key),
        clear: () => values.clear(),
      } as unknown as Storage,
    });
    document.documentElement.removeAttribute("data-admin-theme");
  });

  it("applies a saved theme to the admin wrapper without changing the document theme", async () => {
    localStorage.setItem("adminTheme", "dark");

    render(
      <AdminThemeProvider>
        <span>Admin content</span>
      </AdminThemeProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Admin content").parentElement).toHaveAttribute(
        "data-admin-theme",
        "dark",
      );
    });
    expect(document.documentElement).not.toHaveAttribute("data-admin-theme");
  });
});
