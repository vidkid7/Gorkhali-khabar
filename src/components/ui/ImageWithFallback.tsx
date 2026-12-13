"use client";

import Image, { type ImageProps } from "next/image";
import { useState, type ReactNode } from "react";

type ImageWithFallbackProps = ImageProps & {
  fallback?: ReactNode;
  fallbackClassName?: string;
};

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

  if (failedSrc === props.src || isUnbrandedPlaceholder) {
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
