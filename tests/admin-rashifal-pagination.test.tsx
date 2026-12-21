import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import AdminRashifalPage from "@/app/admin/rashifal/page";

const { count, findMany } = vi.hoisted(() => ({ count: vi.fn(), findMany: vi.fn() }));

vi.mock("@/lib/prisma", () => ({ prisma: { rashifal: { count, findMany } } }));
vi.mock("@/lib/auth-helpers", () => ({ requirePageRole: vi.fn() }));
vi.mock("@/app/admin/rashifal/AdminRashifalActions", () => ({
  AdminRashifalActions: () => null,
  AdminRashifalRow: ({ entry }: { entry: { prediction: string } }) => <tr><td>{entry.prediction}</td></tr>,
}));

beforeEach(() => {
  vi.clearAllMocks();
  count.mockResolvedValue(49);
  findMany.mockResolvedValue([{ id: "older-entry", ad_date: new Date("2025-04-15"), prediction: "Older prediction" }]);
});

it("shows older entries with previous and next links", async () => {
  render(await AdminRashifalPage({ searchParams: Promise.resolve({ page: "2" }) }));

  expect(findMany).toHaveBeenCalledWith({
    skip: 24,
    take: 24,
    orderBy: [{ ad_date: "desc" }, { sign: "asc" }, { id: "asc" }],
  });
  expect(screen.getByText("Older prediction")).toBeInTheDocument();
  expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Previous" })).toHaveAttribute("href", "/admin/rashifal?page=1");
  expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute("href", "/admin/rashifal?page=3");
});

it("shows the last populated page when the requested page is out of range", async () => {
  render(await AdminRashifalPage({ searchParams: Promise.resolve({ page: "99" }) }));

  expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 48 }));
  expect(screen.getByText("Page 3 of 3")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Next" })).not.toBeInTheDocument();
});

it("uses the first page for invalid or repeated page parameters", async () => {
  render(await AdminRashifalPage({ searchParams: Promise.resolve({ page: ["2", "invalid"] }) }));

  expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 0 }));
  expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Previous" })).not.toBeInTheDocument();
});
