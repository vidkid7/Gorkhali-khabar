import { describe, expect, it } from "vitest";
import { slugifyTagName } from "@/lib/tag-slug";

describe("slugifyTagName", () => {
  it("prefers the English label for a readable URL slug", () => {
    expect(slugifyTagName("अडिट परीक्षण ट्याग", "Codex QA Audit 20261208 Updated"))
      .toBe("codex-qa-audit-20261208-updated");
  });

  it("keeps Devanagari text when no English label is available", () => {
    expect(slugifyTagName("अडिट परीक्षण ट्याग")).toBe("अडिट-परीक्षण-ट्याग");
  });

  it("returns an empty string when neither label contains slug characters", () => {
    expect(slugifyTagName("!!!", "---")).toBe("");
  });
});
