"use client";

import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { getYouTubeEmbedUrl, isFacebookReel } from "@/lib/reel-video";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Eye, Play } from "lucide-react";
import { useLanguage, toNepaliDigits } from "@/contexts/LanguageContext";
import { publicContentPath } from "@/lib/public-articles";

export interface Reel {
  id: string;
  video_url: string;
  title: string;
  title_en?: string | null;
  slug: string;
  thumbnail?: string | null;
  view_count?: number;
}

function formatViewCount(value: number, language: "ne" | "en"): string {
  if (language === "ne") return toNepaliDigits(value);
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return value.toLocaleString("en-US");
}

export function ReelsCarousel({ reels }: { reels: Reel[] }) {
  const { language } = useLanguage();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const [playing, setPlaying] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const isNe = language === "ne";

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    const update = () => {
      setCanScrollLeft(node.scrollLeft > 4);
      setCanScrollRight(node.scrollLeft + node.clientWidth < node.scrollWidth - 4);
    };
    update();
    node.addEventListener("scroll", update, { passive: true });
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) setPlaying(current => current === entry.target.getAttribute("data-reel-card") ? null : current);
      }
    });
    node.querySelectorAll("[data-reel-card]").forEach(card => observer.observe(card));
    const ro = new ResizeObserver(update);
    ro.observe(node);
    return () => {
      node.removeEventListener("scroll", update);
      ro.disconnect();
      observer.disconnect();
    };
  }, [reels]);

  if (!reels.length) return null;

  const scroll = (dir: "left" | "right") => {
    const node = scrollRef.current;
    if (!node) return;
    // Scroll by the visible card width plus the gap for natural feel.
    const card = node.querySelector<HTMLElement>("[data-reel-card]");
    const amount = card ? card.getBoundingClientRect().width + 16 : 240;
    node.scrollBy({ left: dir === "left" ? -amount : amount, behavior: "smooth" });
  };

  return (
    <section
      className="overflow-hidden border border-border bg-surface text-foreground shadow-sm"
      style={{ borderRadius: "var(--radius-lg)" }}
      aria-label={isNe ? "गोर्खाली रिल्स खण्ड" : "Gorkhali Reels section"}
    >
      {/* Editorial header strip */}
      <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <span
            className="grid h-10 w-10 place-items-center rounded-full"
            style={{ background: "var(--accent-light)", color: "var(--accent)" }}
            aria-hidden="true"
          >
            <Play className="h-4 w-4 fill-current" />
          </span>
          <div className="grid gap-0.5">
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
              {isNe ? "हेर्नुहोस्" : "Watch"}
            </span>
            <h2
              className="text-[1.05rem] font-black leading-tight"
              style={{ fontFamily: "var(--font-nepali-serif)" }}
            >
              {isNe ? "गोर्खाली रिल्स" : "Gorkhali Reels"}
            </h2>
          </div>
        </div>
        <Link
          href="/reels"
          className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-foreground transition-colors hover:border-primary hover:bg-primary-light hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {isNe ? "सबै" : "All"}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </header>

      <div className="relative bg-surface-alt/40 px-2 py-5 sm:px-4 sm:py-6">
        {canScrollLeft && (
          <button
            type="button"
            onClick={() => scroll("left")}
            className="absolute left-2 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface/95 text-foreground shadow-md transition-all hover:scale-105 hover:border-primary hover:text-primary md:flex"
            aria-label={isNe ? "बायाँ स्क्रोल गर्नुहोस्" : "Scroll reels left"}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}
        {canScrollRight && (
          <button
            type="button"
            onClick={() => scroll("right")}
            className="absolute right-2 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface/95 text-foreground shadow-md transition-all hover:scale-105 hover:border-primary hover:text-primary md:flex"
            aria-label={isNe ? "दायाँ स्क्रोल गर्नुहोस्" : "Scroll reels right"}
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}

        <div
          ref={scrollRef}
          className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto px-2 pb-1"
        >
          {reels.map((reel) => {
            const title = !isNe && reel.title_en ? reel.title_en : reel.title;
            const viewCount = reel.view_count ?? 0;
            const facebook = isFacebookReel(reel.video_url);
            const embed = getYouTubeEmbedUrl(reel.video_url);
            const active = playing === reel.id;
            const stop = () => setPlaying(current => current === reel.id ? null : current);
            return (
              <article key={reel.id} data-reel-card={reel.id} className="w-36 shrink-0 snap-start sm:w-40 xl:w-44"
                onPointerEnter={event => {
                  if (!facebook && event.pointerType === "mouse" && !matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(reel.id);
                }}
                onPointerLeave={event => { if (event.pointerType === "mouse") stop(); }}>
                <div className="relative aspect-[9/16] overflow-hidden rounded-lg bg-slate-950">
                  {facebook ? (
                    <a href={reel.video_url} target="_blank" rel="noopener noreferrer"
                      className="relative flex size-full flex-col items-center justify-center gap-3 bg-blue-900 text-white"
                      aria-label={title + " · Facebook"}>
                      {reel.thumbnail && <ImageWithFallback src={reel.thumbnail} alt="" fill sizes="176px" className="object-cover" />}
                      <span className="relative rounded-full bg-black/65 p-3"><Play aria-hidden="true" size={20} /></span>
                      <span className="relative rounded bg-black/75 px-2 py-1 text-sm">Facebook ↗</span>
                    </a>
                  ) : active && embed ? (
                    <iframe title={title} src={embed + "?autoplay=1&mute=1&playsinline=1"} allow="autoplay; fullscreen" className="size-full" />
                  ) : active ? (
                    <video key={reel.video_url} src={reel.video_url} muted autoPlay playsInline controls
                      className="size-full object-contain" aria-label={title} onEnded={stop}
                      onError={() => { setFailed(reel.id); stop(); }} />
                  ) : (
                    <button type="button" className="grid size-full place-items-center" onClick={() => { setFailed(null); setPlaying(reel.id); }}
                      aria-label={(isNe ? "प्ले " : "Play ") + title}>
                      {reel.thumbnail ? <ImageWithFallback src={reel.thumbnail} alt="" fill sizes="176px" className="object-cover" />
                        : !embed && <video src={reel.video_url + "#t=0.1"} preload="metadata" playsInline muted className="absolute inset-0 size-full object-cover" />}
                      <span className="relative rounded-full bg-black/65 p-3 text-white"><Play aria-hidden="true" size={20} /></span>
                    </button>
                  )}
                  {active && <button type="button" onClick={stop} aria-label={isNe ? "बन्द गर्नुहोस्" : "Close preview"}
                    className="absolute right-2 top-2 size-9 rounded-full bg-black/75 text-xl text-white">×</button>}
                </div>
                <Link href={publicContentPath("/reels", reel.slug)} className="mt-2 line-clamp-2 font-bold leading-snug [overflow-wrap:anywhere] hover:underline">
                  {title}
                </Link>
                {failed === reel.id && !active && <p role="status">{isNe ? "भिडियो चल्न सकेन" : "Video unavailable"}</p>}
                <span className="inline-flex items-center gap-1 text-xs text-muted">
                  <Eye size={14} aria-hidden="true" />{formatViewCount(viewCount, language)}
                </span>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
