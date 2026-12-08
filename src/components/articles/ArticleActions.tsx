"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, Check, Copy, LoaderCircle, Printer, Share2 } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAppAuth } from "@/contexts/AuthContext";

export type ArticleActionsProps = {
  articleId: string;
  title: string;
  url: string;
};

export function ArticleActions({ articleId, title, url }: ArticleActionsProps) {
  const router = useRouter();
  const { language, t } = useLanguage();
  const { status: authStatus } = useAppAuth();
  const [saved, setSaved] = useState(false);
  const [checkingSaved, setCheckingSaved] = useState(false);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (authStatus !== "authenticated") {
      setSaved(false);
      setCheckingSaved(false);
      return;
    }

    const controller = new AbortController();
    setCheckingSaved(true);
    fetch(`/api/v1/bookmarks/${encodeURIComponent(articleId)}`, {
      credentials: "same-origin",
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("bookmark status request failed");
        const payload = await response.json();
        setSaved(Boolean(payload?.success && payload?.data?.bookmarked));
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setFeedback(language === "ne" ? "बुकमार्क स्थिति जाँच गर्न सकिएन" : "Could not check bookmark status");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setCheckingSaved(false);
      });

    return () => controller.abort();
  }, [articleId, authStatus, language]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setFeedback(language === "ne" ? "लिंक कपी भयो" : "Link copied");
    } catch {
      setFeedback(language === "ne" ? "लिंक कपी गर्न सकिएन" : "Could not copy link");
    }
  };

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        return;
      }
    }
    await copyLink();
  };

  const toggleBookmark = async () => {
    setPending(true);
    setFeedback(null);
    try {
      const response = await fetch(saved ? `/api/v1/bookmarks/${articleId}` : "/api/v1/bookmarks", {
        method: saved ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: saved ? undefined : JSON.stringify({ article_id: articleId }),
      });
      if (response.status === 401) {
        router.push(`/auth/login?callbackUrl=${encodeURIComponent(window.location.pathname)}`);
        return;
      }
      if (!response.ok) throw new Error("bookmark request failed");
      setSaved(!saved);
      setFeedback(!saved ? (language === "ne" ? "बुकमार्कमा सुरक्षित भयो" : "Saved to bookmarks") : (language === "ne" ? "बुकमार्कबाट हटाइयो" : "Removed from bookmarks"));
    } catch {
      setFeedback(language === "ne" ? "बुकमार्क गर्न सकिएन" : "Could not update bookmark");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label={language === "ne" ? "समाचारका कार्यहरू" : "Article actions"}>
      <button type="button" onClick={toggleBookmark} disabled={pending || checkingSaved || authStatus === "loading"} className="btn-secondary inline-flex items-center gap-2" aria-pressed={saved}>
        {pending || checkingSaved ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : saved ? <Check className="h-4 w-4" aria-hidden="true" /> : <Bookmark className="h-4 w-4" aria-hidden="true" />}
        <span>{saved ? (language === "ne" ? "सुरक्षित" : "Saved") : t("common.bookmarks")}</span>
      </button>
      <button type="button" onClick={share} className="btn-secondary inline-flex items-center gap-2"><Share2 className="h-4 w-4" aria-hidden="true" /><span>{t("common.share")}</span></button>
      <button type="button" onClick={copyLink} className="btn-secondary inline-flex items-center gap-2"><Copy className="h-4 w-4" aria-hidden="true" /><span>{feedback?.includes("cop") || feedback?.includes("कपी") ? feedback : t("common.copyLink")}</span></button>
      <button type="button" onClick={() => window.print()} className="btn-secondary inline-flex items-center gap-2"><Printer className="h-4 w-4" aria-hidden="true" /><span>{t("common.print")}</span></button>
      {feedback && !feedback.includes("cop") && !feedback.includes("कपी") ? <span className="w-full text-xs text-muted" role="status">{feedback}</span> : null}
    </div>
  );
}
