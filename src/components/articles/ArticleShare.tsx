"use client";

import { useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";
import { toNepaliDigits, useLanguage } from "@/contexts/LanguageContext";

const icons = {
  Facebook: "M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953h-1.513c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z",
  X: "M18.901 1.153h3.68l-8.04 9.19L24 22.847h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.835L0 1.154h7.594l5.243 6.932zM17.61 20.644h2.039L6.486 3.24H4.298z",
  WhatsApp: "M12.04 0C5.46 0 .11 5.35.1 11.93c0 2.1.55 4.16 1.59 5.97L0 24l6.25-1.64a11.9 11.9 0 0 0 5.79 1.48h.01c6.58 0 11.94-5.35 11.94-11.93A11.9 11.9 0 0 0 12.04 0zm.01 21.82c-1.78 0-3.52-.48-5.04-1.38l-.36-.22-3.71.97.99-3.61-.24-.37a9.9 9.9 0 1 1 8.36 4.61zm5.43-7.42c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.9-.79-1.5-1.77-1.67-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.79.37-.27.3-1.04 1.02-1.04 2.49 0 1.47 1.07 2.89 1.22 3.09.15.2 2.1 3.2 5.08 4.49.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35z",
  LinkedIn: "M20.447 20.45h-3.554v-5.57c0-1.327-.026-3.036-1.85-3.036-1.85 0-2.133 1.445-2.133 2.94v5.666H9.355V9h3.413v1.562h.046a3.74 3.74 0 0 1 3.365-1.85c3.601 0 4.268 2.371 4.268 5.456v6.282zM5.337 7.433A2.06 2.06 0 1 1 5.336 3.31a2.06 2.06 0 0 1 .001 4.123zM7.119 20.45H3.555V9H7.12v11.45zM22.225 0H1.771C.792 0 0 .774 0 1.729V22.27C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.27V1.729C24 .774 23.2 0 22.222 0z",
};

export function ArticleShare({ title, titleEn, url, articleId, initialClicks }: { articleId?: string; initialClicks?: number; title: string; titleEn?: string; url: string }) {
  const { language } = useLanguage();
  const ne = language === "ne";
  const [feedback, setFeedback] = useState<"copied" | "failed" | null>(null);
  const [compose, setCompose] = useState(false);
  const [clicks, setClicks] = useState(initialClicks);
  const [countFailed, setCountFailed] = useState(false);
  async function recordClick() {
    if (!articleId || initialClicks === undefined) return;
    try {
      const response = await fetch(`/api/v1/articles/${encodeURIComponent(articleId)}/share-click`, {
        method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: "{}",
      });
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (!Number.isSafeInteger(data.share_clicks)) throw new Error();
      setClicks(previous => Math.max(previous ?? 0, data.share_clicks));
      setCountFailed(false);
    } catch {
      setCountFailed(true);
    }
  }
  const total = initialClicks === undefined ? undefined : Math.max(initialClicks, clicks ?? 0);
  const link = encodeURIComponent(url);
  const shareTitle = ne ? title : titleEn || title;
  const text = encodeURIComponent(shareTitle);
  const destinations = {
    Facebook: `https://www.facebook.com/sharer/sharer.php?u=${link}`,
    X: `https://x.com/intent/post?url=${link}&text=${text}`,
    WhatsApp: `https://wa.me/?text=${encodeURIComponent(`${shareTitle} ${url}`)}`,
    LinkedIn: `https://www.linkedin.com/sharing/share-offsite/?url=${link}`,
  };

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setFeedback("copied");
    } catch {
      setFeedback("failed");
    }
  }

  async function share(messenger = false) {
    setFeedback(null);
    setCompose(messenger);
    if (navigator.share) {
      try {
        await navigator.share({ title: shareTitle, url });
        setCompose(false);
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") { setCompose(false); return; }
      }
    }
    await copyLink();
  }

  const shareLabel = ne ? "अन्य माध्यमबाट सेयर गर्नुहोस्" : "More sharing options";
  const messengerLabel = ne ? "Messenger मा सेयर गर्नुहोस्" : "Share on Messenger";

  return (
    <div className="article-share" onClickCapture={event => {
      if ((event.target as Element).closest(".article-share__icon")) void recordClick();
    }}>
      <span className="article-share__label" aria-live="polite">
        {total === undefined ? (ne ? "सेयर गर्नुहोस्" : "Share") : (
          <><strong className="text-base text-primary">{ne ? toNepaliDigits(total) : total.toLocaleString("en-US")}</strong> {ne ? "सेयर क्लिक" : "Share clicks"}</>
        )}
        {countFailed && <small className="block">{ne ? "गणना अपडेट भएन" : "Count unavailable"}</small>}
      </span>
      {(Object.keys(destinations) as Array<keyof typeof destinations>).map((name) => (
        <a className="article-share__icon" key={name} data-network={name} href={destinations[name]} target="_blank" rel="noopener noreferrer" aria-label={ne ? `${name} मा सेयर गर्नुहोस्` : `Share on ${name}`} title={name}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d={icons[name]} /></svg>
        </a>
      ))}
      <button type="button" className="article-share__icon" data-network="Messenger" onClick={() => share(true)} title={ne ? "सेयर सूचीबाट Messenger छान्नुहोस्" : "Choose Messenger from the share sheet"} aria-label={messengerLabel}>
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M12 1C5.7 1 1 5.6 1 11.6c0 3.4 1.5 6.3 4.1 8.2L5.3 23l3.4-1.6c1 .3 2.1.5 3.3.5 6.3 0 11-4.5 11-10.3S18.3 1 12 1Zm-7 14 5.9-6.4 3.3 2.6L19 8.5 13.2 15l-3.4-2.6Z" /></svg>
      </button>
      <button type="button" className="article-share__icon" onClick={() => share()} title={shareLabel} aria-label={shareLabel}>
        <Share2 size={18} aria-hidden="true" />
      </button>
      <button type="button" className="article-share__icon" title={ne ? "लिंक कपी गर्नुहोस्" : "Copy link"} aria-label={ne ? "लिंक कपी गर्नुहोस्" : "Copy link"} onClick={copyLink}>
        {feedback === "copied" ? <Check size={18} aria-hidden="true" /> : <Link2 size={18} aria-hidden="true" />}
      </button>
      {compose && (
        <a className="col-span-full basis-full text-sm underline" href="https://www.facebook.com/messages/new/" target="_blank" rel="noopener noreferrer">
          {ne ? "Messenger खोलेर लिंक टाँस्नुहोस्" : "Open Messenger and paste the link"}
        </a>
      )}
      <span className={feedback ? "col-span-full order-3 basis-full text-sm" : "sr-only"} role="status">
        {feedback === "copied" ? (ne ? "लिंक कपी भयो" : "Link copied")
          : feedback === "failed" ? (ne ? "लिंक कपी गर्न सकिएन" : "Could not copy link") : ""}
      </span>
      {feedback === "failed" && (
        <input className="site-field" aria-label={ne ? "समाचारको लिंक" : "Article link"} readOnly value={url} onFocus={(event) => event.currentTarget.select()} />
      )}
    </div>
  );
}
