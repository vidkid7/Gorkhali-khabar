"use client";

import { mediaUploadError, uploadMediaFile } from "@/lib/upload-media-client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";

export const dynamic = "force-dynamic";

const SETTINGS_LOAD_TIMEOUT_MS = 15_000;

interface SiteSettings {
  site_name?: { ne: string; en: string };
  site_tagline?: { ne: string; en: string };
  site_logo?: string;
  primary_color?: string;
  contact_phone?: string;
  contact_email?: string;
  contact_address?: { ne: string; en: string };
  social_facebook?: string;
  social_twitter?: string;
  social_youtube?: string;
  social_instagram?: string;
  social_tiktok?: string;
  features_comments?: boolean;
  features_bookmarks?: boolean;
  features_reels?: boolean;
  features_galleries?: boolean;
  [key: string]: unknown;
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SiteSettings>({});
  const [loading, setLoading] = useState(true);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), SETTINGS_LOAD_TIMEOUT_MS);
    try {
      const res = await fetch("/api/v1/admin/settings", { signal: controller.signal });
      const data = await res.json().catch(() => ({}));
      if (
        !res.ok ||
        !data.success ||
        !data.data ||
        typeof data.data !== "object" ||
        Array.isArray(data.data) ||
        Object.keys(data.data).length === 0
      ) {
        setSettings({});
        setSettingsLoaded(false);
        setLoadError(data.error || "No settings were returned. Reload settings before saving.");
        return;
      }
      setSettings(flattenSettings(data.data));
      setSettingsLoaded(true);
    } catch {
      setSettings({});
      setSettingsLoaded(false);
      setLoadError(
        controller.signal.aborted
          ? "Settings request timed out. Please retry."
          : "Network error while loading settings.",
      );
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  function flattenSettings(raw: Record<string, unknown>): SiteSettings {
    const flat: SiteSettings = {};
    for (const [key, value] of Object.entries(raw)) {
      flat[key] = value;
    }
    return flat;
  }

  function updateSetting(key: string, value: unknown) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  function updateNestedSetting(key: string, lang: "ne" | "en", value: string) {
    setSettings((prev) => {
      const current = (prev[key] as { ne: string; en: string } | undefined) ?? { ne: "", en: "" };
      return { ...prev, [key]: { ...current, [lang]: value } };
    });
  }

  async function handleSave() {
    if (!settingsLoaded) {
      setMessage("Settings have not loaded. Reload them before saving.");
      return;
    }
    setSaving(true);
    setMessage("");

    try {
      const res = await fetch("/api/v1/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setMessage("Settings saved successfully");
      } else {
        setMessage(data.error || "Failed to save");
      }
    } catch {
      setMessage("Network error");
    } finally {
      setSaving(false);
    }
  }

  const inputStyle = {
    background: "var(--surface)",
    border: "1px solid var(--border)",
    color: "var(--foreground)",
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Settings</h1>
        <p role="status" aria-live="polite" className="text-sm" style={{ color: "var(--muted)" }}>
          Loading settings…
        </p>
        <div className="skeleton h-64 w-full" />
      </div>
    );
  }

  if (!settingsLoaded) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Settings</h1>
        <div role="alert" className="p-3 rounded-md text-sm" style={{ background: "#fecaca", color: "#991b1b" }}>
          {loadError || "Settings are unavailable."}
        </div>
        <button onClick={() => void loadSettings()} className="btn-secondary">
          Retry loading settings
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">Settings</h1>
        <button
          onClick={handleSave}
          disabled={saving || !settingsLoaded}
          className="btn-primary w-full sm:w-auto"
          style={{ opacity: saving ? 0.6 : 1 }}
        >
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </div>

      {message && (
        <div
          role={message.includes("success") ? "status" : "alert"}
          className="p-3 rounded-md text-sm"
          style={{
            background: message.includes("success") ? "#bbf7d0" : "#fecaca",
            color: message.includes("success") ? "#166534" : "#991b1b",
          }}
        >
          {message}
        </div>
      )}

      {/* Branding */}
      <section className="card p-5 space-y-4">
        <h2 className="text-lg font-semibold">Branding</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Site Name (Nepali)</label>
            <input
              type="text"
              value={(settings.site_name as { ne: string; en: string } | undefined)?.ne ?? ""}
              onChange={(e) => updateNestedSetting("site_name", "ne", e.target.value)}
              className="w-full px-3 py-2 rounded-md text-sm"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Site Name (English)</label>
            <input
              type="text"
              value={(settings.site_name as { ne: string; en: string } | undefined)?.en ?? ""}
              onChange={(e) => updateNestedSetting("site_name", "en", e.target.value)}
              className="w-full px-3 py-2 rounded-md text-sm"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Tagline (Nepali)</label>
            <input
              type="text"
              value={(settings.site_tagline as { ne: string; en: string } | undefined)?.ne ?? ""}
              onChange={(e) => updateNestedSetting("site_tagline", "ne", e.target.value)}
              className="w-full px-3 py-2 rounded-md text-sm"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Tagline (English)</label>
            <input
              type="text"
              value={(settings.site_tagline as { ne: string; en: string } | undefined)?.en ?? ""}
              onChange={(e) => updateNestedSetting("site_tagline", "en", e.target.value)}
              className="w-full px-3 py-2 rounded-md text-sm"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Logo</label>
            <div className="flex items-center gap-3">
              {(settings.site_logo as string) ? (
                <Image
                  src={settings.site_logo as string}
                  alt="Current logo"
                  width={58}
                  height={58}
                  className="w-[58px] h-[58px] rounded-lg object-contain border border-border"
                />
              ) : (
                <div className="w-12 h-12 rounded-lg bg-surface-alt flex items-center justify-center text-lg font-bold border border-border">
                  स
                </div>
              )}
              <div className="flex-1 flex gap-2">
                <input
                  type="text"
                  value={(settings.site_logo as string) ?? ""}
                  onChange={(e) => updateSetting("site_logo", e.target.value)}
                  placeholder="Logo URL or upload below"
                  className="flex-1 px-3 py-2 rounded-md text-sm"
                  style={inputStyle}
                />
                <label className="btn-secondary !py-2 !px-3 text-xs cursor-pointer whitespace-nowrap">
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setMessage("Uploading site logo…");
                      try {
                        const media = await uploadMediaFile(file, "site logo");
                        updateSetting("site_logo", media.url);
                        setMessage("Logo uploaded successfully");
                      } catch (error) {
                        setMessage(mediaUploadError(error, "Network error while uploading site logo."));
                      } finally {
                        e.target.value = "";
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Primary Color</label>
            <input
              type="color"
              value={(settings.primary_color as string) ?? "#c62828"}
              onChange={(e) => updateSetting("primary_color", e.target.value)}
              className="w-16 h-9 rounded-md cursor-pointer"
            />
          </div>
        </div>
      </section>

      {/* Contact Info */}
      <section className="card p-5 space-y-4">
        <h2 className="text-lg font-semibold">Contact Information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { key: "editor_name", label: "Editor Name" },
            { key: "registration_number", label: "Registration Number" },
          ].map(({ key, label }) => (
            <label key={key} className="block text-sm font-medium">
              {label}
              <input
                type="text"
                maxLength={255}
                value={(settings[key] as string) ?? ""}
                onChange={(e) => updateSetting(key, e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-md text-sm"
                style={inputStyle}
              />
            </label>
          ))}
          <div>
            <label className="block text-sm font-medium mb-1">Phone</label>
            <input
              type="text"
              value={(settings.contact_phone as string) ?? ""}
              onChange={(e) => updateSetting("contact_phone", e.target.value)}
              className="w-full px-3 py-2 rounded-md text-sm"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              type="email"
              value={(settings.contact_email as string) ?? ""}
              onChange={(e) => updateSetting("contact_email", e.target.value)}
              className="w-full px-3 py-2 rounded-md text-sm"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Address (Nepali)</label>
            <input
              type="text"
              value={(settings.contact_address as { ne: string; en: string } | undefined)?.ne ?? ""}
              onChange={(e) => updateNestedSetting("contact_address", "ne", e.target.value)}
              className="w-full px-3 py-2 rounded-md text-sm"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Address (English)</label>
            <input
              type="text"
              value={(settings.contact_address as { ne: string; en: string } | undefined)?.en ?? ""}
              onChange={(e) => updateNestedSetting("contact_address", "en", e.target.value)}
              className="w-full px-3 py-2 rounded-md text-sm"
              style={inputStyle}
            />
          </div>
        </div>
      </section>

      {/* Social Media */}
      <section className="card p-5 space-y-4">
        <h2 className="text-lg font-semibold">Social Media</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { key: "social_facebook", label: "Facebook URL" },
            { key: "social_twitter", label: "Twitter URL" },
            { key: "social_youtube", label: "YouTube URL" },
            { key: "social_instagram", label: "Instagram URL" },
            { key: "social_tiktok", label: "TikTok URL" },
          ].map((field) => (
            <div key={field.key}>
              <label className="block text-sm font-medium mb-1">{field.label}</label>
              <input
                type="text"
                value={(settings[field.key] as string) ?? ""}
                onChange={(e) => updateSetting(field.key, e.target.value)}
                className="w-full px-3 py-2 rounded-md text-sm"
                style={inputStyle}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Feature Toggles */}
      <section className="card p-5 space-y-4">
        <h2 className="text-lg font-semibold">Feature Toggles</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { key: "features_comments", label: "Comments" },
            { key: "features_bookmarks", label: "Bookmarks" },
            { key: "features_reels", label: "Reels" },
            { key: "features_galleries", label: "Galleries" },
          ].map((toggle) => (
            <label key={toggle.key} className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={!!settings[toggle.key]}
                onChange={(e) => updateSetting(toggle.key, e.target.checked)}
                className="w-4 h-4"
              />
              <span className="text-sm font-medium">{toggle.label}</span>
            </label>
          ))}
        </div>
      </section>
    </div>
  );
}
