import sanitizeHtml from "sanitize-html";
import { cloudinaryMediaCors, editorialImageAlignments, editorialImageDimension, editorialImageSizes, isEditorialUrl } from "@/lib/editor-media";

const articleSanitizeConfig: sanitizeHtml.IOptions = {
  allowedTags: [
    "p",
    "br",
    "strong",
    "em",
    "u",
    "s",
    "del",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "ul",
    "ol",
    "li",
    "a",
    "img",
    "blockquote",
    "pre",
    "code",
    "table",
    "thead",
    "tbody",
    "tr",
    "th",
    "td",
    "figure",
    "figcaption",
    "iframe",
    "video",
    "source",
    "div",
    "span",
  ],
  allowedAttributes: {
    a: ["href", "title", "target", "rel"],
    img: ["src", "alt", "title", "width", "height", "loading", "crossorigin"],
    figure: [
      { name: "data-align", values: [...editorialImageAlignments] },
      { name: "data-size", values: editorialImageSizes.map(String) },
    ],
    td: ["colspan", "rowspan", "colwidth"],
    th: ["colspan", "rowspan", "colwidth"],
    iframe: ["src", "title", "width", "height", "allow", "allowfullscreen"],
    video: ["src", "controls", "poster", "width", "height"],
    source: ["src", "type"],
    "*": ["class"],
  },
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesByTag: {
    img: ["http", "https"],
    video: ["http", "https"],
    source: ["http", "https"],
  },
  allowedIframeHostnames: [
    "www.youtube.com",
    "youtube.com",
    "www.youtube-nocookie.com",
  ],
  transformTags: {
    figure: (_tagName, attribs) => {
      const next = { ...attribs };
      if (!editorialImageAlignments.some((align) => align === next["data-align"])) delete next["data-align"];
      if (!editorialImageSizes.some((size) => String(size) === next["data-size"])) delete next["data-size"];
      return { tagName: "figure", attribs: next };
    },
    img: (_tagName, attribs) => {
      const width = editorialImageDimension(attribs.width);
      const height = editorialImageDimension(attribs.height);
      const next = { ...attribs };
      if (!isEditorialUrl(next.src ?? "")) delete next.src;
      const cors = cloudinaryMediaCors(next.src ?? "");
      if (cors) next.crossorigin = cors;
      else delete next.crossorigin;
      if (!width) delete next.width;
      if (!height) delete next.height;
      return { tagName: "img", attribs: next };
    },
    a: (_tagName, attribs) => ({
      tagName: "a",
      attribs: {
        ...attribs,
        rel: "noopener noreferrer",
        target: attribs.target === "_self" ? "_self" : "_blank",
      },
    }),
  },
  exclusiveFilter: (frame) =>
    (frame.tag === "iframe" || frame.tag === "img") && !frame.attribs.src,
};

export function sanitizeArticleHtml(html: string) {
  return sanitizeHtml(html, articleSanitizeConfig);
}

export function hasArticleBody(sanitizedHtml: string) {
  return /<(?:img|iframe|video)\b/i.test(sanitizedHtml)
    || Boolean(sanitizeHtml(sanitizedHtml, { allowedTags: [], allowedAttributes: {} }).replace(/&nbsp;/gi, " ").trim());
}

const commentSanitizeConfig: sanitizeHtml.IOptions = {
  allowedTags: [],
  allowedAttributes: {},
};

export function sanitizeCommentHtml(html: string) {
  return sanitizeHtml(html, commentSanitizeConfig).trim();
}
