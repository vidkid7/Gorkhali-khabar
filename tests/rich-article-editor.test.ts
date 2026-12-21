import { afterEach, describe, expect, it } from "vitest";
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { TableKit } from "@tiptap/extension-table";
import { EditorialFigure, EditorialVideo } from "@/components/admin/editor-nodes";
import { hasArticleBody, sanitizeArticleHtml } from "@/lib/html";

let editor: Editor | undefined;

function createEditor(content: string) {
  editor = new Editor({ extensions: [StarterKit, TableKit, EditorialFigure, EditorialVideo], content });
  return editor;
}

afterEach(() => { editor?.destroy(); });

describe("single-source rich article content", () => {
  it("keeps headings, marks, quotes, and places a formatted image between paragraphs", () => {
    const documentEditor = createEditor("<h2>Heading</h2><p><strong>One</strong> <em>paragraph</em>.</p><p>After</p><blockquote><p>A quote</p></blockquote>");
    let position = 0;
    documentEditor.state.doc.forEach((node, offset) => { if (node.textContent === "After") position = offset; });
    const inserted = documentEditor.commands.insertContentAt(position, {
      type: "editorialFigure",
      attrs: { src: "/images/editorial/sample-stories.webp", alt: "Illustration", caption: "A caption", align: "right", size: 50 },
    });
    expect(inserted).toBe(true);
    const original = sanitizeArticleHtml(documentEditor.getHTML());
    expect(original).toMatch(/<\/p><figure class="editorial-figure" data-align="right" data-size="50">.*<figcaption>A caption<\/figcaption><\/figure><p>After<\/p>/);
    expect(original).toContain("<strong>One</strong> <em>paragraph</em>");
    expect(original).toContain("<blockquote><p>A quote</p></blockquote>");
    documentEditor.commands.setContent(original);
    documentEditor.state.doc.descendants((node) => { if (node.type.name === "editorialFigure") expect(node.attrs).toMatchObject({ caption: "A caption", size: 50, align: "right" }); });
    expect(sanitizeArticleHtml(documentEditor.getHTML())).toBe(original);
  });

  it("keeps legacy tables, stored image dimensions and video during an edit", () => {
    const documentEditor = createEditor('<p>Legacy</p><img src="/images/demo.webp" alt="Cover" width="720" height="480"><table><tbody><tr><td><p>Cell</p></td></tr></tbody></table><video controls src="/videos/demo-reel.mp4"></video>');
    const roundTrip = sanitizeArticleHtml(documentEditor.getHTML());
    expect(roundTrip).toContain('width="720"');
    expect(roundTrip).toContain('height="480"');
    expect(roundTrip).toContain("<p>Cell</p>");
    expect(roundTrip).toContain('src="/videos/demo-reel.mp4"');
  });

  it("passes arrangement attributes only from the approved list and strips unsafe image sources", () => {
    const result = sanitizeArticleHtml('<figure class="editorial-figure" data-size="200" data-align="bottom" style="width:100vw"><img src="javascript:bad" width="10000" alt="Image"><figcaption>Caption</figcaption></figure>');
    expect(result).not.toMatch(/(data-size|data-align|style=|<img)/);
    expect(hasArticleBody(sanitizeArticleHtml("<p> &nbsp; </p>"))).toBe(false);
    expect(hasArticleBody(sanitizeArticleHtml('<img src="/images/photo.webp">'))).toBe(true);
  });

  it("loads Cloudinary photos with CORS in the editor and on public pages", () => {
    const storedImage = '<img src="https://res.cloudinary.com/demo/image/upload/photo.png">';
    const documentEditor = createEditor(storedImage);
    expect(documentEditor.view.dom.querySelector("img")?.crossOrigin).toBe("anonymous");
    expect(sanitizeArticleHtml(storedImage)).toContain('crossorigin="anonymous"');
    expect(sanitizeArticleHtml('<img src="https://example.test/photo.png" crossorigin="use-credentials">')).not.toContain("crossorigin");
  });
});
