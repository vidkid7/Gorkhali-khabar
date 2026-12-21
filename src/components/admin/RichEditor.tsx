"use client";

import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TableKit } from "@tiptap/extension-table";
import { Bold, Heading2, Heading3, ImagePlus, Italic, Link, List, ListOrdered, Quote, Redo2, Undo2 } from "lucide-react";
import { EditorialFigure, EditorialVideo } from "@/components/admin/editor-nodes";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { editorialImageAlignments, editorialImageSizes, isEditorialUrl, type EditorialImage } from "@/lib/editor-media";

const noImage: EditorialImage = { src: "", alt: "", caption: "", align: "center", size: 100 };
const tools = [
  { icon: Heading2, label: "Heading 2", active: (e: Editor) => e.isActive("heading", { level: 2 }), run: (e: Editor) => e.chain().focus().toggleHeading({ level: 2 }).run() },
  { icon: Heading3, label: "Heading 3", active: (e: Editor) => e.isActive("heading", { level: 3 }), run: (e: Editor) => e.chain().focus().toggleHeading({ level: 3 }).run() },
  { icon: Bold, label: "Bold", active: (e: Editor) => e.isActive("bold"), run: (e: Editor) => e.chain().focus().toggleBold().run() },
  { icon: Italic, label: "Italic", active: (e: Editor) => e.isActive("italic"), run: (e: Editor) => e.chain().focus().toggleItalic().run() },
  { icon: List, label: "Bulleted list", active: (e: Editor) => e.isActive("bulletList"), run: (e: Editor) => e.chain().focus().toggleBulletList().run() },
  { icon: ListOrdered, label: "Numbered list", active: (e: Editor) => e.isActive("orderedList"), run: (e: Editor) => e.chain().focus().toggleOrderedList().run() },
  { icon: Quote, label: "Quote", active: (e: Editor) => e.isActive("blockquote"), run: (e: Editor) => e.chain().focus().toggleBlockquote().run() },
] as const;

const extensions = [
  StarterKit.configure({ link: { openOnClick: false, defaultProtocol: "https" } }),
  TableKit.configure({ table: { resizable: false } }),
  EditorialFigure,
  EditorialVideo,
];

export function RichEditor({ id, label, value, onChange }: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const lastValue = useRef(value);
  const [panel, setPanel] = useState<"link" | "image" | null>(null);
  const [href, setHref] = useState("");
  const [image, setImage] = useState<EditorialImage>(noImage);
  const [editingImage, setEditingImage] = useState(false);
  const [error, setError] = useState("");
  const editor = useEditor({
    immediatelyRender: false,
    extensions,
    content: value,
    editorProps: { attributes: { id, class: "prose-news rich-editor-surface", role: "textbox", "aria-multiline": "true", "aria-labelledby": `${id}-label` } },
    onUpdate: ({ editor: current }) => {
      const html = current.isEmpty ? "" : current.getHTML();
      lastValue.current = html;
      onChange(html);
    },
  });
  const selectionState = useEditorState({
    editor,
    selector: ({ editor: current }) => current ? {
      marks: tools.map(({ active }) => active(current)),
      link: current.isActive("link"),
      image: current.isActive("editorialFigure"),
    } : null,
  });

  useEffect(() => {
    if (!editor || lastValue.current === value) return;
    lastValue.current = value;
    editor.commands.setContent(value, { emitUpdate: false });
  }, [editor, value]);

  if (!editor) return <p className="text-sm text-muted" role="status">Opening {label.toLowerCase()} editor…</p>;

  function openLink() {
    setError("");
    setHref(String(editor?.getAttributes("link").href ?? ""));
    setPanel("link");
  }

  function openImage() {
    const selected = editor?.isActive("editorialFigure") ?? false;
    setError("");
    setEditingImage(selected);
    setImage(selected ? { ...noImage, ...editor?.getAttributes("editorialFigure") } : noImage);
    setPanel("image");
  }

  function applyLink() {
    if (!editor) return;
    const url = href.trim();
    if (!isEditorialUrl(url, true)) {
      setError("Enter a valid web address, local link or mailto address.");
      return;
    }
    if (editor.state.selection.empty && !editor.isActive("link")) {
      editor.chain().focus().insertContent({ type: "text", text: url, marks: [{ type: "link", attrs: { href: url } }] }).run();
    } else editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
    setPanel(null);
  }

  function applyImage() {
    if (!editor) return;
    const src = image.src.trim();
    if (!isEditorialUrl(src)) {
      setError("Choose an image or enter a valid HTTP(S) image URL.");
      return;
    }
    const attrs = { ...image, src, alt: image.alt.trim(), caption: image.caption.trim() };
    if (editingImage) editor.chain().focus().updateAttributes("editorialFigure", attrs).run();
    else editor.chain().focus().insertContent({ type: "editorialFigure", attrs }).run();
    setPanel(null);
  }

  return (
    <div className="rich-editor" onKeyDown={(event) => {
      if (event.key === "Escape" && panel) { setPanel(null); editor.commands.focus(); }
    }}>
      <p id={`${id}-label`} className="mb-2 text-sm font-semibold">{label}</p>
      <div className="editor-toolbar" role="group" aria-label={`${label} formatting`}>
        {tools.map(({ icon: Icon, label: toolLabel, run }, index) => (
          <button type="button" key={toolLabel} className="editor-tool" title={toolLabel} aria-label={toolLabel} aria-pressed={selectionState?.marks[index] ?? false} onClick={() => run(editor)}>
            <Icon size={17} aria-hidden="true" />
          </button>
        ))}
        <button type="button" className="editor-tool" title="Edit link" aria-label="Edit link" aria-pressed={selectionState?.link ?? false} onClick={openLink}><Link size={17} aria-hidden="true" /></button>
        <button type="button" className="editor-tool" title={selectionState?.image ? "Edit image" : "Insert image"} aria-label={selectionState?.image ? "Edit image" : "Insert image"} onClick={openImage}><ImagePlus size={17} aria-hidden="true" /></button>
        <button type="button" className="editor-tool" title="Undo" aria-label="Undo" onClick={() => editor.chain().focus().undo().run()}><Undo2 size={17} aria-hidden="true" /></button>
        <button type="button" className="editor-tool" title="Redo" aria-label="Redo" onClick={() => editor.chain().focus().redo().run()}><Redo2 size={17} aria-hidden="true" /></button>
      </div>
      {panel === "link" && <div className="grid gap-3 border-x border-border bg-surface-alt p-3">
        <label className="grid gap-1 text-sm font-semibold">Link URL
          <input className="site-field" value={href} onChange={(event) => setHref(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); applyLink(); } }} />
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="editor-tool" onClick={applyLink}>Apply link</button>
          {selectionState?.link && <button type="button" className="editor-tool" onClick={() => { editor.chain().focus().extendMarkRange("link").unsetLink().run(); setPanel(null); }}>Remove link</button>}
          <button type="button" className="editor-tool" onClick={() => { setPanel(null); editor.commands.focus(); }}>Cancel</button>
        </div>
        {error && <p className="text-error" role="alert">{error}</p>}
      </div>}
      {panel === "image" && <div className="grid gap-3 border-x border-border bg-surface-alt p-3">
        <label className="grid gap-1 text-sm font-semibold">Image URL
          <input className="site-field" value={image.src} onChange={(event) => setImage({ ...image, src: event.target.value, width: null, height: null })} />
        </label>
        <div><MediaPicker onSelect={(asset) => setImage((current) => ({ ...current, src: asset.url, alt: asset.alt_text ?? current.alt, width: null, height: null }))} /></div>
        <label className="grid gap-1 text-sm font-semibold">Alt text
          <input className="site-field" value={image.alt} onChange={(event) => setImage({ ...image, alt: event.target.value })} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">Caption
          <input className="site-field" value={image.caption} onChange={(event) => setImage({ ...image, caption: event.target.value })} />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-semibold">Alignment
            <select className="site-field" value={image.align} onChange={(event) => setImage({ ...image, align: event.target.value as EditorialImage["align"] })}>
              {editorialImageAlignments.map((align) => <option key={align} value={align}>{align[0].toUpperCase() + align.slice(1)}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-semibold">Width
            <select className="site-field" value={image.size} onChange={(event) => setImage({ ...image, size: Number(event.target.value) as EditorialImage["size"] })}>
              {editorialImageSizes.map((size) => <option key={size} value={size}>{size}%</option>)}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="editor-tool" onClick={applyImage}>{editingImage ? "Update image" : "Add image"}</button>
          {editingImage && <button type="button" className="editor-tool text-error" onClick={() => { editor.chain().focus().deleteSelection().run(); setPanel(null); }}>Remove image</button>}
          <button type="button" className="editor-tool" onClick={() => { setPanel(null); editor.commands.focus(); }}>Cancel</button>
        </div>
        {error && <p className="text-error" role="alert">{error}</p>}
      </div>}
      <EditorContent editor={editor} />
    </div>
  );
}
