"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { X } from "lucide-react";

export type AdPositionType =
  | "HEADER"
  | "SIDEBAR"
  | "IN_ARTICLE"
  | "FOOTER"
  | "BETWEEN_SECTIONS";

export type AdFormat = "leaderboard" | "banner" | "sidebar" | "sidebar-tall" | "mobile-sticky";

interface AdSlotProps {
  position: AdPositionType;
  format?: AdFormat;
  className?: string;
  compactLabel?: boolean;
  dismissible?: boolean;
}

interface Ad {
  id: string;
  title: string;
  image_url: string | null;
  target_url: string;
  position: { type: string; width?: number | null; height?: number | null };
}

const formatByPosition: Record<AdPositionType, AdFormat> = {
  HEADER: "leaderboard",
  SIDEBAR: "sidebar",
  IN_ARTICLE: "banner",
  FOOTER: "leaderboard",
  BETWEEN_SECTIONS: "banner",
};

export function AdSlot({
  position,
  format = formatByPosition[position],
  className = "",
  compactLabel = false,
  dismissible = false,
}: AdSlotProps) {
  const [ad, setAd] = useState<Ad | null>(null);
  const [imgError, setImgError] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const impressionTracked = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    async function loadAd() {
      try {
        const res = await fetch(`/api/v1/ads?position=${position}`, { signal: controller.signal });
        if (!res.ok) return;
        const json = await res.json();
        const ads = (json.success && Array.isArray(json.data) ? json.data as Ad[] : [])
          .filter((candidate) => candidate.image_url
            && !candidate.image_url.includes("picsum.photos")
            && !candidate.image_url.includes("placeholder-news.svg"));
        const selected = ads[Math.floor(Math.random() * ads.length)];
        if (!selected) return;
        setAd(selected);
        if (!impressionTracked.current) {
          impressionTracked.current = true;
          fetch(`/api/v1/ads/${selected.id}/impression`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: "{}",
            signal: controller.signal,
          }).catch(() => {});
        }
      } catch {
        // Keep the reserved branded placeholder when an ad request fails.
      }
    }
    loadAd();
    return () => controller.abort();
  }, [position]);

  if (dismissed) return null;

  const clickAd = () => {
    if (!ad) return;
    fetch(`/api/v1/ads/${ad.id}/click`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    }).catch(() => {});
  };

  const width = ad?.position.width || (format === "sidebar" ? 300 : 970);
  const height = ad?.position.height || (format === "sidebar-tall" ? 600 : format === "sidebar" ? 250 : format === "mobile-sticky" ? 50 : 90);
  const creative = ad && ad.image_url && !imgError ? (
    <Image
      src={ad.image_url}
      alt={ad.title}
      width={width}
      height={height}
      className="ad-slot__image"
      onError={() => setImgError(true)}
      sizes={format === "sidebar" || format === "sidebar-tall" ? "300px" : "(max-width: 640px) 320px, 970px"}
    />
  ) : (
    <span className="ad-slot__placeholder" aria-hidden="true">
      {format === "mobile-sticky" ? "विज्ञापन" : ""}
    </span>
  );

  return (
    <aside
      className={`ad-slot ad-slot--${format} ${className}`}
      data-position={position}
      data-format={format}
      aria-label="विज्ञापन"
    >
      {format !== "mobile-sticky" && (
        <span className={`ad-slot__label ${compactLabel ? "ad-slot__label--compact" : ""}`}>
          विज्ञापन
        </span>
      )}
      {ad && !imgError ? (
        <a
          href={ad.target_url}
          target="_blank"
          rel="noopener noreferrer sponsored"
          onClick={clickAd}
          className="ad-slot__creative"
        >
          {creative}
        </a>
      ) : (
        <div className="ad-slot__creative ad-slot__creative--placeholder" role="img" aria-label="विज्ञापनका लागि आरक्षित स्थान">
          {creative}
        </div>
      )}
      {dismissible && (
        <button
          type="button"
          className="ad-slot__dismiss"
          onClick={() => setDismissed(true)}
          aria-label="विज्ञापन बन्द गर्नुहोस्"
        >
          <X aria-hidden="true" />
        </button>
      )}
    </aside>
  );
}
