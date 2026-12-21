import { describe, expect, it } from "vitest";
import { validateAdminSettingsInput } from "@/lib/admin-settings-validation";

describe("admin settings validation", () => {
  it("rejects malformed contact email values", () => {
    expect(validateAdminSettingsInput({ contact_email: "not-an-email" })).toBeTruthy();
  });

  it("accepts a blank contact email and valid settings values", () => {
    expect(validateAdminSettingsInput({
      contact_email: "",
      editor_name: "Example Editor",
      registration_number: "1234",
      primary_color: "#07579B",
      features_bookmarks: true,
      homepage_section_order: ["latest", "popular"],
      site_name: { ne: "गोर्खाली खबर", en: "Gorkhali Khabar" },
      social_facebook: "https://example.test/gorkhali",
      site_logo: "/icons/logo.png",
    })).toBeNull();
  });

  it("rejects invalid feature, localized, color, and URL values", () => {
    expect(validateAdminSettingsInput({ features_comments: "true" })).toBeTruthy();
    expect(validateAdminSettingsInput({ site_name: { ne: "नाम" } })).toBeTruthy();
    expect(validateAdminSettingsInput({ primary_color: "red" })).toBeTruthy();
    expect(validateAdminSettingsInput({ social_twitter: "javascript:alert(1)" })).toBeTruthy();
  });

  it("rejects empty and non-object payloads", () => {
    expect(validateAdminSettingsInput({})).toBeTruthy();
    expect(validateAdminSettingsInput([])).toBeTruthy();
    expect(validateAdminSettingsInput(null)).toBeTruthy();
  });

  it("rejects invalid publisher details", () => {
    expect(validateAdminSettingsInput({ editor_name: ["Invalid"] })).toBeTruthy();
    expect(validateAdminSettingsInput({ registration_number: "a".repeat(256) })).toBeTruthy();
  });
});
