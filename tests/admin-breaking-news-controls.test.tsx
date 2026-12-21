import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AdminBreakingNewsForm } from "@/components/admin/AdminBreakingNewsForm";
import { AdminBreakingNewsToggle } from "@/components/admin/AdminBreakingNewsToggle";
import { AdminRoleProvider } from "@/components/admin/AdminRoleProvider";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

describe("admin breaking news controls", () => {
  it("associates the create form fields with their visible labels", () => {
    render(<AdminBreakingNewsForm />);

    expect(screen.getByLabelText("Title")).toBeRequired();
    expect(screen.getByLabelText("Article Link (Article ID, optional)")).toBeInTheDocument();
    expect(screen.getByLabelText("Expires At")).toHaveAttribute("type", "datetime-local");
  });

  it.each(["ADMIN", "EDITOR"] as const)("discards unsaved edits on reopening as %s", (role) => {
    const { container } = render(
      <AdminRoleProvider role={role}>
        <AdminBreakingNewsToggle id="qa-breaking-news" isActive title="Original" articleId="article-1" />
      </AdminRoleProvider>,
    );
    const view = within(container);
    expect(Boolean(view.queryByRole("button", { name: "Delete" }))).toBe(role === "ADMIN");

    fireEvent.click(view.getByRole("button", { name: "Edit" }));
    expect(view.getByLabelText("Article ID")).toHaveValue("article-1");
    expect(view.getByLabelText("Expires At")).toHaveAttribute("type", "datetime-local");
    fireEvent.change(view.getByLabelText("Title"), { target: { value: "Unsaved title" } });
    fireEvent.click(view.getByRole("button", { name: "Cancel" }));
    fireEvent.click(view.getByRole("button", { name: "Edit" }));
    expect(view.getByLabelText("Title")).toHaveValue("Original");
  });
});
