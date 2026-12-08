"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { BrandWordmark } from "@/components/layout/BrandWordmark";
import { useLanguage } from "@/contexts/LanguageContext";
import { ApiError, apiClient } from "@/lib/api/client";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const { language, t } = useLanguage();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [canReset, setCanReset] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    getSupabaseBrowserClient().auth.getClaims()
      .then(({ data, error: claimsError }) => {
        if (!active) return;
        const hasSession = !claimsError && Boolean(data?.claims?.sub);
        setCanReset(hasSession);
        if (!hasSession) {
          setError(language === "ne" ? "रिसेट लिंक अमान्य वा म्याद सकिएको छ" : "This reset link is invalid or has expired.");
        }
      })
      .catch(() => {
        if (active) setError(language === "ne" ? "Supabase Auth सेटअप गरिएको छैन" : "Supabase Auth is not configured.");
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => { active = false; };
  }, [language]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password !== confirm) { setError(t("auth.confirmPassword")); return; }
    setLoading(true); setError(null);
    try {
      await apiClient.post("/api/v1/auth/reset-password", { password });
      setMessage(language === "ne" ? "पासवर्ड रिसेट भयो" : "Password reset successfully.");
    } catch (resetError) {
      setError(resetError instanceof ApiError ? resetError.message : t("common.error"));
    } finally { setLoading(false); }
  }

  return <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12"><section className="w-full max-w-md"><div className="mb-8 flex justify-center"><BrandWordmark compact priority /></div><div className="utility-panel p-6 sm:p-8"><h1 className="text-2xl font-bold" style={{ fontFamily: "var(--font-nepali-serif)" }}>{t("auth.resetPassword")}</h1>{message ? <div className="mt-5 space-y-4"><p className="border border-success/30 bg-success-light p-3 text-sm text-success" role="status">{message}</p><Link href="/auth/login" className="btn-primary block text-center">{t("common.login")}</Link></div> : <form onSubmit={handleSubmit} className="mt-6 space-y-4"><div><label htmlFor="new-password" className="block text-sm font-medium">{t("auth.newPassword")}</label><input id="new-password" type="password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} className="input mt-1 w-full" autoComplete="new-password" /></div><div><label htmlFor="confirm-password" className="block text-sm font-medium">{t("auth.confirmPassword")}</label><input id="confirm-password" type="password" required minLength={8} value={confirm} onChange={(event) => setConfirm(event.target.value)} className="input mt-1 w-full" autoComplete="new-password" /></div>{error && <p className="border border-error/30 bg-error-light p-3 text-sm text-error" role="alert">{error}</p>}<button type="submit" disabled={loading || checkingSession || !canReset} className="btn-primary w-full">{loading || checkingSession ? t("common.loading") : t("common.resetPassword")}</button></form>}</div></section></main>;
}
