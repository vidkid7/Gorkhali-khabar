import { describe, expect, it } from "vitest";
import { formatAdminDate } from "@/lib/admin-date";

describe("formatAdminDate", () => {
  it("uses stable Nepali digits and Kathmandu time", () => {
    expect(formatAdminDate("2026-12-08T18:30:00.000Z")).toBe("२०२६-१२-०९");
  });

  it("handles missing and invalid dates", () => {
    expect(formatAdminDate(null)).toBe("—");
    expect(formatAdminDate("not a date")).toBe("—");
  });
});
