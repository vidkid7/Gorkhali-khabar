"use client";

import Link from "next/link";
import { FormEvent, Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BrandWordmark } from "@/components/layout/BrandWordmark";
import { useLanguage } from "@/contexts/LanguageContext";
import { ApiError, apiClient } from "@/lib/api/client";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

function ResetPasswordForm() {
  const { language, t } = useLanguage();
  const invalidLink = useSearchParams().get("error") === "invalid_link";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [canReset, setCanReset] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (invalidLink) return;
    let active = true;
    getSupabaseBrowserClient().auth.getClaims()
      .then(({ data, error: claimsError }) => {
        if (!active) return;
        setCanReset(!claimsError && Boolean(data?.claims?.sub));
      })
      .catch(() => {
        if (active) setError(language === "ne" ? "Supabase Auth सेटअप गरिएको छैन" : "Supabase Auth is not configured.");
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => { active = false; };
  }, [invalidLink, language]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (invalidLink || !canReset || checkingSession || loading) return;
    if (password !== confirm) { setError(t("auth.confirmPassword")); return; }
    setLoading(true); setError(null);
    try {
      await apiClient.post("/api/v1/auth/reset-password", { password });
      setMessage(language === "ne" ? "पासवर्ड रिसेट भयो" : "Password reset successfully.");
    } catch (resetError) {
      setError(resetError instanceof ApiError ? resetError.message : t("common.error"));
    } finally { setLoading(false); }
  }

  if (message) return (
    <div className="mt-5 space-y-4">
      <p className="border border-success/30 bg-success-light p-3 text-sm text-success" role="status">{message}</p>
      <Link href="/auth/login" className="btn-primary block text-center">{t("common.login")}</Link>
    </div>
  );

  if (!invalidLink && checkingSession) return <p className="mt-5" role="status">{t("common.loading")}</p>;

  if (invalidLink || !canReset) return (
    <div className="mt-5 space-y-4">
      <p className="border border-error/30 bg-error-light p-3 text-sm text-error" role="alert">
        {error || (language === "ne"
          ? "रिसेट लिंक खोल्न सकिएन। नयाँ लिंक माग्नुहोस् र अनुरोध गरेकै ब्राउजरमा खोल्नुहोस्।"
          : "This reset link could not be opened. Request a new link and open it in the browser you used to request it.")}
      </p>
      <Link href="/auth/forgot-password" className="btn-primary block text-center">
        {language === "ne" ? "नयाँ लिंक माग्नुहोस्" : "Request a new link"}
      </Link>
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      <div>
        <label htmlFor="new-password" className="block text-sm font-medium">{t("auth.newPassword")}</label>
        <input id="new-password" type="password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} className="input mt-1 w-full" autoComplete="new-password" />
      </div>
      <div>
        <label htmlFor="confirm-password" className="block text-sm font-medium">{t("auth.confirmPassword")}</label>
        <input id="confirm-password" type="password" required minLength={8} value={confirm} onChange={(event) => setConfirm(event.target.value)} className="input mt-1 w-full" autoComplete="new-password" />
      </div>
      {error && <p className="border border-error/30 bg-error-light p-3 text-sm text-error" role="alert">{error}</p>}
      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? t("common.loading") : t("common.resetPassword")}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  const { t } = useLanguage();
  return (
    <main className="account-shell">
      <section className="utility-panel account-panel">
        <div className="account-brand mb-6"><BrandWordmark compact priority /></div>
        <h1 className="text-2xl font-bold" style={{ fontFamily: "var(--font-nepali-serif)" }}>{t("auth.resetPassword")}</h1>
        <Suspense fallback={<p className="mt-5" role="status">{t("common.loading")}</p>}>
          <ResetPasswordForm />
        </Suspense>
      </section>
    </main>
  );
}
