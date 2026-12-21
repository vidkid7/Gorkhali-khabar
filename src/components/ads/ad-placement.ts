export function shouldInsertSectionAd(index: number): boolean {
  return (index + 1) % 3 === 0;
}

export function shouldShowInArticleAd(
  wordCount: number | null | undefined,
): boolean {
  return typeof wordCount === "number" && wordCount >= 500;
}

export function splitHtmlAtParagraph(html: string): {
  beforeAd: string;
  afterAd: string;
} {
  const boundaries: number[] = [];
  const voidTags = new Set(["img", "br", "source", "hr", "wbr"]);
  let depth = 0;
  // Sanitized article HTML can contain paragraphs nested in quotes, lists and tables.
  for (const tag of html.matchAll(/<(\/?)([a-z][\w-]*)(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi)) {
    const name = tag[2].toLowerCase();
    if (voidTags.has(name)) continue;
    if (tag[1]) {
      depth = Math.max(0, depth - 1);
      if (name === "p" && depth === 0) boundaries.push((tag.index ?? 0) + tag[0].length);
    } else if (!tag[0].endsWith("/>")) depth++;
  }

  if (boundaries.length < 2) {
    return { beforeAd: html, afterAd: "" };
  }

  const midpoint = html.length / 2;
  const splitAt = boundaries
    .slice(0, -1)
    .reduce((closest, candidate) => (
      Math.abs(candidate - midpoint) < Math.abs(closest - midpoint)
        ? candidate
        : closest
    ));

  return {
    beforeAd: html.slice(0, splitAt),
    afterAd: html.slice(splitAt),
  };
}
