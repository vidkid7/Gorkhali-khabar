"use client";

import Image, { type ImageProps } from "next/image";
import { useState, type ReactNode } from "react";

type ImageWithFallbackProps = ImageProps & {
  fallback?: ReactNode;
  fallbackClassName?: string;
};

const configuredRemoteHosts = new Set([
  "res.cloudinary.com",
  "picsum.photos",
  "fastly.picsum.photos",
]);

function isSupportedImageSource(src: ImageProps["src"]) {
  if (typeof src !== "string") return true;
  if (src.startsWith("/") || src.startsWith("data:") || src.startsWith("blob:")) return true;

  try {
    const url = new URL(src);
    return url.protocol === "https:"
      && url.port === ""
      && url.username === ""
      && url.password === ""
      && configuredRemoteHosts.has(url.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function ImageWithFallback({
  alt,
  fallback,
  fallbackClassName,
  onError,
  fill,
  ...props
}: ImageWithFallbackProps) {
  const [failedSrc, setFailedSrc] = useState<ImageProps["src"] | null>(null);
  const isUnbrandedPlaceholder = typeof props.src === "string" && props.src.includes("picsum.photos");
  const isUnsupportedSource = !isSupportedImageSource(props.src);

  if (failedSrc === props.src || isUnbrandedPlaceholder || isUnsupportedSource) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={
          fallbackClassName ??
          `${fill ? "absolute inset-0" : "relative h-full w-full"} overflow-hidden bg-surface-alt`
        }
        style={{ backgroundImage: "url('/images/placeholder-news.svg')", backgroundPosition: "center", backgroundSize: "cover" }}
      >
        {fallback}
      </div>
    );
  }

  return (
    <Image
      {...props}
      fill={fill}
      alt={alt}
      onError={(event) => {
        setFailedSrc(props.src);
        onError?.(event);
      }}
    />
  );
}
