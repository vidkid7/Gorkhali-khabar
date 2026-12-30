"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, Check, LoaderCircle, Printer } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAppAuth } from "@/contexts/AuthContext";
import { ArticleShare } from "@/components/articles/ArticleShare";

export type ArticleActionsProps = {
  articleId: string;
  shareClicks?: number;
  title: string;
  url: string;
};

export function ArticleActions({ shareClicks, articleId, title, url }: ArticleActionsProps) {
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

  const bookmarkLabel = saved ? (language === "ne" ? "सुरक्षित" : "Saved") : t("common.bookmarks");
  return (
    <>
      <ArticleShare key={articleId} articleId={articleId} initialClicks={shareClicks} title={title} url={url} />
      <div className="article-share__tools" role="group" aria-label={language === "ne" ? "समाचारका कार्यहरू" : "Article actions"}>
        <button type="button" onClick={toggleBookmark} disabled={pending || checkingSaved || authStatus === "loading"} className="article-share__icon" aria-label={bookmarkLabel} title={bookmarkLabel} aria-pressed={saved}>
          {pending || checkingSaved ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : saved ? <Check className="h-4 w-4" aria-hidden="true" /> : <Bookmark className="h-4 w-4" aria-hidden="true" />}
        </button>
        <button type="button" onClick={() => window.print()} className="article-share__icon" aria-label={t("common.print")} title={t("common.print")}><Printer className="h-4 w-4" aria-hidden="true" /></button>
      </div>
      {feedback && <span className="order-3 w-full text-center text-xs text-muted" role="status">{feedback}</span>}
    </>
  );
}
