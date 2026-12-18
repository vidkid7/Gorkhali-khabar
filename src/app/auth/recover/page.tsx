"use client";

import Link from "next/link";
import { FormEvent, useState, useSyncExternalStore } from "react";
import { BrandWordmark } from "@/components/layout/BrandWordmark";
import { useLanguage } from "@/contexts/LanguageContext";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { isRecoveryHash, readSupabaseRecoveryLink } from "@/lib/supabase/recovery-link";

function subscribeToHashChange(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

export default function RecoverPage() {
  const { language, t } = useLanguage();
  const nepali = language === "ne";
  const hash = useSyncExternalStore(subscribeToHashChange, () => window.location.hash, () => "");
  const hashToken = new URLSearchParams(hash.slice(1)).get("token_hash");
  const emailToken = isRecoveryHash(hashToken) ? hashToken : null;
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (checking) return;
    const tokenHash = emailToken ?? readSupabaseRecoveryLink(link, getSupabasePublicConfig()?.url);
    if (!tokenHash) {
      setError(nepali ? "इमेलबाट पूरा रिसेट लिंक कपी गर्नुहोस्।" : "Copy the full reset link from the email.");
      return;
    }

    setChecking(true);
    setError("");
    try {
      const response = await fetch("/api/v1/auth/confirm-recovery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tokenHash }),
      });
      if (response.ok) {
        window.location.replace("/auth/reset-password");
        return;
      }
      if (response.status === 400) {
        setError(nepali
          ? "यो लिंक प्रयोग भइसकेको छ वा म्याद सकिएको छ। नयाँ लिंक माग्नुहोस्।"
          : "This link has already been used or has expired. Request a new link.");
      } else {
        setError(nepali ? "अहिले लिंक जाँच्न सकिएन। केही बेरपछि पुनः प्रयास गर्नुहोस्।" : "Couldn’t verify the link right now. Try again in a moment.");
      }
    } catch {
      setError(nepali ? "इन्टरनेट जडान जाँच्नुहोस् र पुनः प्रयास गर्नुहोस्।" : "Check your connection and try again.");
    }
    setChecking(false);
  }

  return (
    <main className="account-shell">
      <section className="utility-panel account-panel">
        <div className="account-brand mb-6"><BrandWordmark compact priority /></div>
        <h1 className="text-2xl font-bold">{t("auth.resetPassword")}</h1>
        <form onSubmit={confirm} className="mt-5 space-y-4">
          {!emailToken && (
            <div>
              <label htmlFor="recovery-email-link" className="block text-sm font-medium">
                {nepali ? "इमेलमा आएको रिसेट लिंक" : "Reset link from your email"}
              </label>
              <p className="mt-1 text-sm text-muted" id="recovery-link-hint">
                {nepali
                  ? "नयाँ इमेलको रिसेट लिंक नखोली कपी गर्नुहोस् र यहाँ टाँस्नुहोस्।"
                  : "Copy the reset link from the newest email without opening it, then paste it here."}
              </p>
              <input id="recovery-email-link" type="url" autoComplete="off" autoCapitalize="none"
                spellCheck={false} required aria-describedby="recovery-link-hint" value={link}
                onChange={(event) => setLink(event.target.value)} className="input mt-2 w-full" />
            </div>
          )}
          {error && <p role="alert" className="text-sm text-error">{error}</p>}
          <button type="submit" className="btn-primary w-full" disabled={checking}>
            {checking ? t("common.loading") : nepali ? "अगाडि बढ्नुहोस्" : "Continue to set a password"}
          </button>
        </form>
        <Link href="/auth/forgot-password" className="mt-5 block text-center text-sm text-primary hover:underline">
          {nepali ? "नयाँ लिंक माग्नुहोस्" : "Request a new link"}
        </Link>
      </section>
    </main>
  );
}
