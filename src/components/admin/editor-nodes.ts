import { Node } from "@tiptap/core";
import type { DOMOutputSpec } from "@tiptap/pm/model";
import { cloudinaryMediaCors, editorialImageAlignments, editorialImageDimension, editorialImageSizes, isEditorialUrl, type EditorialImage } from "@/lib/editor-media";

function sourceImage(element: HTMLElement): EditorialImage | false {
  const img = element.matches("img") ? element : element.querySelector("img");
  const src = img?.getAttribute("src") ?? "";
  if (!img || !isEditorialUrl(src)) return false;

  const align = editorialImageAlignments.find((value) => value === element.dataset.align) ?? "center";
  const size = editorialImageSizes.find((value) => String(value) === element.dataset.size) ?? 100;
  return {
    src,
    alt: img.getAttribute("alt") ?? "",
    caption: element.querySelector("figcaption")?.textContent ?? "",
    align,
    size,
    width: editorialImageDimension(img.getAttribute("width")),
    height: editorialImageDimension(img.getAttribute("height")),
  };
}

export const EditorialFigure = Node.create({
  name: "editorialFigure",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    const attribute = (value: string | number | null) => ({ default: value, rendered: false });
    return {
      src: attribute(""),
      alt: attribute(""),
      caption: attribute(""),
      align: attribute("center"),
      size: attribute(100),
      width: attribute(null),
      height: attribute(null),
    };
  },
  parseHTML() {
    return [{ tag: "figure", priority: 60, getAttrs: sourceImage }, { tag: "img", getAttrs: sourceImage }];
  },
  renderHTML({ node }) {
    const { src, alt, caption, align, size, width, height } = node.attrs as EditorialImage;
    const image: DOMOutputSpec = ["img", {
      crossorigin: cloudinaryMediaCors(src),
      src: isEditorialUrl(src) ? src : null,
      alt,
      width: editorialImageDimension(width),
      height: editorialImageDimension(height),
      loading: "lazy",
    }];
    return ["figure", { class: "editorial-figure", "data-align": align, "data-size": size }, image,
      ...(caption ? [["figcaption", {}, caption] as DOMOutputSpec] : []),
    ];
  },
});

function videoAttrs(element: HTMLElement) {
  const src = element.getAttribute("src") || element.querySelector("source")?.getAttribute("src") || "";
  if (!isEditorialUrl(src)) return false;
  const poster = element.getAttribute("poster") ?? "";
  return { src, poster: isEditorialUrl(poster) ? poster : null };
}

function iframeAttrs(element: HTMLElement) {
  const src = element.getAttribute("src") ?? "";
  if (!src.startsWith("https://") || !isEditorialUrl(src)) return false;
  const host = new URL(src).hostname;
  if (!["www.youtube.com", "youtube.com", "www.youtube-nocookie.com"].includes(host)) return false;
  return { src, title: element.getAttribute("title") ?? "Embedded video", frame: true };
}

// Existing videos and YouTube embeds remain part of the document when articles are edited.
export const EditorialVideo = Node.create({
  name: "editorialVideo",
  group: "block",
  atom: true,
  addAttributes() {
    return {
      src: { default: "", rendered: false },
      poster: { default: null, rendered: false },
      title: { default: null, rendered: false },
      frame: { default: false, rendered: false },
    };
  },
  parseHTML() {
    return [{ tag: "video", getAttrs: videoAttrs }, { tag: "iframe", getAttrs: iframeAttrs }];
  },
  renderHTML({ node }) {
    return node.attrs.frame
      ? ["iframe", { src: node.attrs.src, title: node.attrs.title, allowfullscreen: "" }]
      : ["video", { src: node.attrs.src, poster: node.attrs.poster, controls: "" }];
  },
  addNodeView() {
    return () => {
      const dom = document.createElement("div");
      dom.className = "editor-video-node";
      dom.textContent = "Embedded video";
      return { dom };
    };
  },
});
