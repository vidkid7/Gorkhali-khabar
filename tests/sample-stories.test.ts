import { describe, expect, it } from "vitest";
import { filterSampleStories, sampleStories, sampleTopics } from "@/lib/sample-stories";

describe("sample story catalog", () => {
  it("contains six distinct bilingual stories with complete bodies and known categories", () => {
    expect(sampleStories).toHaveLength(6);
    expect(new Set(sampleStories.map((story) => story.slug)).size).toBe(6);
    for (const story of sampleStories) {
      expect(sampleTopics[story.category]).toBeDefined();
      for (const language of ["ne", "en"] as const) {
        expect(story.body[language].length).toBeGreaterThan(1);
        expect(story.excerpt[language]).toBeTruthy();
        expect(story.alt[language]).toBeTruthy();
      }
    }
  });

  it("filters by topic and matches English or Nepali search terms", () => {
    expect(filterSampleStories("khelkud", " CRICKET ").map((story) => story.slug)).toEqual(["behind-the-community-cricket-nets"]);
    expect(filterSampleStories("", "तरकारी")).toHaveLength(1);
    expect(filterSampleStories("samaj", "cricket")).toEqual([]);
  });
});
