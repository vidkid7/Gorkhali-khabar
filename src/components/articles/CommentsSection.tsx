"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { LoaderCircle, MessageCircle, Send } from "lucide-react";
import { useSiteConfig } from "@/contexts/SiteConfigContext";
import { useAppAuth } from "@/contexts/AuthContext";
import { formatStableDate } from "@/lib/utils";
import { useLanguage, toNepaliDigits } from "@/contexts/LanguageContext";
import { apiClient, ApiError } from "@/lib/api/client";

type CommentItem = {
  id: string;
  content: string;
  created_at: string;
  user?: { id: string; name: string | null; image?: string | null } | null;
  children?: CommentItem[];
};

type CommentPage = { data: CommentItem[]; total: number; totalPages: number };

function CommentCard({
  comment,
  language,
  onReply,
  depth = 0,
}: {
  comment: CommentItem;
  language: "ne" | "en";
  onReply: (comment: CommentItem) => void;
  depth?: number;
}) {
  const author = comment.user?.name || (language === "ne" ? "पाठक" : "Reader");
  const date = new Date(comment.created_at);
  const dateLabel = Number.isNaN(date.getTime())
    ? ""
    : formatStableDate(date, language);

  return (
    <li className={depth > 0 ? "ml-5 border-l border-border pl-4 sm:ml-8" : ""}>
      <article className="py-4">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-alt font-bold text-foreground" aria-hidden="true">
            {author.trim().charAt(0).toLocaleUpperCase() || "?"}
          </span>
          <span className="font-semibold text-foreground">{author}</span>
          {dateLabel && <time dateTime={comment.created_at}>{dateLabel}</time>}
        </div>
        <p className="whitespace-pre-wrap break-words text-sm leading-6 text-foreground">{comment.content}</p>
        {depth === 0 && (
          <button type="button" onClick={() => onReply(comment)} className="mt-2 text-xs font-semibold text-accent hover:underline">
            {language === "ne" ? "जवाफ दिनुहोस्" : "Reply"}
          </button>
        )}
      </article>
      {comment.children?.length ? (
        <ul className="space-y-1">
          {comment.children.map((child) => (
            <CommentCard key={child.id} comment={child} language={language} onReply={onReply} depth={depth + 1} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export function CommentsSection({ articleId }: { articleId: string }) {
  const { config } = useSiteConfig();
  return config.features_comments ? <ArticleComments key={articleId} articleId={articleId} /> : null;
}

function ArticleComments({ articleId }: { articleId: string }) {
  const router = useRouter();
  const { language, t } = useLanguage();
  const { data: session, status: authStatus } = useAppAuth();
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [replyTo, setReplyTo] = useState<CommentItem | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  const loadPage = useCallback(async (nextPage: number, append: boolean, signal?: AbortSignal) => {
    setError(null);
    if (append) setLoadingMore(true);
    else setLoading(true);
    try {
      const result = await apiClient.get<CommentPage>(
        `/api/v1/comments?article_id=${encodeURIComponent(articleId)}&page=${nextPage}&pageSize=20`,
        { cache: "no-store", signal },
      );
      setComments((current) => append ? [...current, ...result.data] : result.data);
      setTotal(result.total);
      setTotalPages(result.totalPages);
      setPage(nextPage);
    } catch (cause) {
      if (!signal?.aborted) {
        setError(cause instanceof ApiError ? cause.message : (language === "ne" ? "टिप्पणीहरू लोड गर्न सकिएन।" : "Could not load comments."));
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, [articleId, language]);

  useEffect(() => {
    const controller = new AbortController();
    void loadPage(1, false, controller.signal);
    return () => controller.abort();
  }, [loadPage]);

  const handleReply = (comment: CommentItem) => {
    setReplyTo(comment);
    setSuccess(null);
    document.getElementById("article-comment-input")?.focus();
  };

  const submitComment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!session) {
      const callback = `${window.location.pathname}#comments`;
      router.push(`/auth/login?callbackUrl=${encodeURIComponent(callback)}`);
      return;
    }
    if (!session.user.email_verified) {
      setError(language === "ne" ? "टिप्पणी गर्न पहिले आफ्नो इमेल प्रमाणित गर्नुहोस्।" : "Verify your email before posting a comment.");
      return;
    }

    const trimmed = content.trim();
    if (!trimmed || trimmed.length > 2000) return;
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      await apiClient.post("/api/v1/comments", {
        article_id: articleId,
        content: trimmed,
        ...(replyTo ? { parent_id: replyTo.id } : {}),
      });
      setContent("");
      setReplyTo(null);
      setSuccess(language === "ne" ? "टिप्पणी समीक्षा पछि देखिनेछ।" : "Your comment is submitted and will appear after review.");
      await loadPage(1, false);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : (language === "ne" ? "टिप्पणी पठाउन सकिएन। फेरि प्रयास गर्नुहोस्।" : "Could not submit your comment. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  const commentText = language === "ne" ? "टिप्पणी" : "comments";
  const commentCount = language === "ne" ? toNepaliDigits(total) : total;

  return (
    <section id="comments" aria-labelledby="article-comments-heading" className="scroll-mt-24 border-t border-border pt-6">
      <h2 id="article-comments-heading" className="mb-4 flex items-center gap-2 text-xl font-bold" style={{ fontFamily: "var(--font-nepali-serif)" }}>
        <MessageCircle className="h-5 w-5 text-accent" aria-hidden="true" />
        {t("article.comments")} <span className="text-sm font-medium text-muted">({commentCount} {commentText})</span>
      </h2>

      {authStatus === "authenticated" && !session?.user.email_verified && (
        <p className="mb-4 rounded-lg border border-border bg-surface-alt p-3 text-sm text-muted">
          {language === "ne" ? "टिप्पणी लेख्न इमेल प्रमाणित हुनुपर्छ। आफ्नो इमेलमा आएको प्रमाणिकरण लिंक खोल्नुहोस्।" : "Email verification is required to comment. Open the verification link sent to your email."}
        </p>
      )}
      {authStatus === "unauthenticated" && (
        <p className="mb-4 text-sm text-muted">
          {language === "ne" ? "टिप्पणी गर्न " : "Please "}
          <Link className="font-semibold text-accent underline" href={`/auth/login?callbackUrl=${encodeURIComponent(`${typeof window === "undefined" ? "" : window.location.pathname}#comments`)}`}>
            {language === "ne" ? "लगइन गर्नुहोस्" : "sign in"}
          </Link>
          {language === "ne" ? "।" : " to comment."}
        </p>
      )}

      <form onSubmit={submitComment} className="mb-6 space-y-3">
        {replyTo && (
          <div className="flex items-center justify-between gap-3 rounded-md bg-surface-alt px-3 py-2 text-xs text-muted">
            <span>{language === "ne" ? `${replyTo.user?.name || "पाठक"} लाई जवाफ दिँदै` : `Replying to ${replyTo.user?.name || "Reader"}`}</span>
            <button type="button" className="font-semibold text-accent hover:underline" onClick={() => setReplyTo(null)}>{language === "ne" ? "रद्द" : "Cancel"}</button>
          </div>
        )}
        <label className="sr-only" htmlFor="article-comment-input">{t("article.writeComment")}</label>
        <textarea
          id="article-comment-input"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder={t("article.writeComment")}
          rows={4}
          maxLength={2000}
          required
          disabled={submitting || authStatus === "loading"}
          className="w-full resize-y rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20 disabled:opacity-60"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-muted">{language === "ne" ? `${toNepaliDigits(content.length)} / २०००` : `${content.length} / 2000`}</span>
          <button type="submit" disabled={submitting || !content.trim() || authStatus === "loading"} className="btn-primary inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-60">
            {submitting ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
            {t("article.submitComment")}
          </button>
        </div>
      </form>

      {error && <p role="alert" className="mb-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {success && <p role="status" className="mb-4 rounded-lg border border-green-300 bg-green-50 p-3 text-sm text-green-800">{success}</p>}

      {loading ? (
        <div className="flex items-center gap-2 py-6 text-sm text-muted" role="status"><LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />{language === "ne" ? "टिप्पणी लोड हुँदैछ…" : "Loading comments…"}</div>
      ) : comments.length ? (
        <>
          <ul className="divide-y divide-border">
            {comments.map((comment) => <CommentCard key={comment.id} comment={comment} language={language} onReply={handleReply} />)}
          </ul>
          {page < totalPages && (
            <button type="button" onClick={() => void loadPage(page + 1, true)} disabled={loadingMore} className="btn-secondary mt-4 inline-flex items-center gap-2">
              {loadingMore && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {language === "ne" ? "थप टिप्पणीहरू" : "Load more comments"}
            </button>
          )}
        </>
      ) : !error ? (
        <p className="py-5 text-sm text-muted">{language === "ne" ? "अहिलेसम्म कुनै स्वीकृत टिप्पणी छैन।" : "No approved comments yet."}</p>
      ) : (
        <button type="button" onClick={() => void loadPage(1, false)} className="btn-secondary">{language === "ne" ? "फेरि प्रयास गर्नुहोस्" : "Try again"}</button>
      )}
    </section>
  );
}
