"use client";

import { useState } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Placeholder } from "@tiptap/extensions";
import { useFormContext } from "react-hook-form";
import { BoldIcon, Heading2Icon, Heading3Icon, ItalicIcon, LinkIcon, ListIcon, ListOrderedIcon, QuoteIcon, Redo2Icon, Undo2Icon, type LucideIcon } from "lucide-react";
import { LOCALE_LABELS, type Locale } from "@/lib/i18n/locales";
import type { TiptapDoc } from "@/lib/rich-text/doc";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/input";
import { errorAt } from "@/components/dashboard/form/editor-form";
import { useSiteLocales } from "@/components/dashboard/form/localized-field";
import { cn } from "@/lib/utils";

/**
 * Post body: a Tiptap editor per language (tabs, main language first). Only formatting the site
 * renders is offered (lib/validation/rich-text.ts enforces the same list on the server): headings
 * 2–3, bold, italic, lists, quotes and links.
 */
export function RichTextField({ name, label }: { name: string; label: string }) {
  const { locales, defaultLocale } = useSiteLocales();
  const { getValues, formState } = useFormContext();
  const [active, setActive] = useState<Locale>(defaultLocale);
  const error = errorAt(formState.errors, `${name}.${active}`);

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {locales.length > 1 ? (
        <div role="tablist" aria-label="Language of the post" className="flex flex-wrap gap-1">
          {locales.map((l) => (
            <button
              key={l}
              type="button"
              role="tab"
              aria-selected={l === active}
              onClick={() => setActive(l)}
              className={cn(
                "rounded-md border px-2 py-1 text-xs font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                l === active ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-accent",
                errorAt(formState.errors, `${name}.${l}`) && l !== active && "border-destructive text-destructive",
              )}
            >
              <span lang={LOCALE_LABELS[l].htmlLang}>{LOCALE_LABELS[l].native}</span>
            </button>
          ))}
        </div>
      ) : null}
      {locales.map((l) => (
        <div key={l} hidden={l !== active}>
          <LocaleEditor name={`${name}.${l}`} locale={l} initial={(getValues(`${name}.${l}`) as TiptapDoc | null) ?? null} copyFrom={l !== defaultLocale ? `${name}.${defaultLocale}` : null} />
        </div>
      ))}
      {error ? (
        <p className="text-xs font-medium text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function LocaleEditor({ name, locale, initial, copyFrom }: { name: string; locale: Locale; initial: TiptapDoc | null; copyFrom: string | null }) {
  const { setValue, getValues } = useFormContext();
  const editor = useEditor({
    immediatelyRender: false, // server-rendered page: create the editor in the browser only
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        codeBlock: false,
        link: { openOnClick: false, autolink: true, protocols: ["http", "https", "mailto", "tel"], defaultProtocol: "https" },
      }),
      Placeholder.configure({ placeholder: locale === "en" ? "Write your post…" : "" }),
    ],
    content: initial ?? undefined,
    editorProps: {
      attributes: {
        lang: LOCALE_LABELS[locale].htmlLang,
        class: "prose-dashboard min-h-56 px-3 py-2 outline-none",
        "aria-label": `Post text in ${LOCALE_LABELS[locale].english}`,
      },
    },
    onUpdate: ({ editor }) => setValue(name, editor.isEmpty ? null : (editor.getJSON() as TiptapDoc), { shouldDirty: true, shouldValidate: false }),
  });

  return (
    <div className="overflow-hidden rounded-md border focus-within:ring-[3px] focus-within:ring-ring/50">
      {editor ? <Toolbar editor={editor} /> : <div className="h-10 border-b bg-muted/40" />}
      <EditorContent editor={editor} />
      {copyFrom && editor ? (
        <div className="border-t px-2 py-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 text-xs"
            onClick={() => {
              const source = getValues(copyFrom) as TiptapDoc | null;
              if (source) editor.commands.setContent(source, { emitUpdate: true });
            }}
          >
            Copy from the main language
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      link: e.isActive("link"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });
  const chain = () => editor.chain().focus();
  const tools: { icon: LucideIcon; label: string; on: boolean; run: () => void; disabled?: boolean }[] = [
    { icon: Heading2Icon, label: "Heading", on: state.h2, run: () => chain().toggleHeading({ level: 2 }).run() },
    { icon: Heading3Icon, label: "Small heading", on: state.h3, run: () => chain().toggleHeading({ level: 3 }).run() },
    { icon: BoldIcon, label: "Bold", on: state.bold, run: () => chain().toggleBold().run() },
    { icon: ItalicIcon, label: "Italic", on: state.italic, run: () => chain().toggleItalic().run() },
    { icon: ListIcon, label: "Bulleted list", on: state.bullet, run: () => chain().toggleBulletList().run() },
    { icon: ListOrderedIcon, label: "Numbered list", on: state.ordered, run: () => chain().toggleOrderedList().run() },
    { icon: QuoteIcon, label: "Quote", on: state.quote, run: () => chain().toggleBlockquote().run() },
    {
      icon: LinkIcon,
      label: state.link ? "Remove link" : "Add link",
      on: state.link,
      run: () => {
        if (state.link) return void chain().unsetLink().run();
        const href = window.prompt("Link address (https://…)")?.trim();
        if (href && /^(https?:\/\/|mailto:|tel:)/i.test(href)) chain().extendMarkRange("link").setLink({ href }).run();
      },
    },
    { icon: Undo2Icon, label: "Undo", on: false, run: () => chain().undo().run(), disabled: !state.canUndo },
    { icon: Redo2Icon, label: "Redo", on: false, run: () => chain().redo().run(), disabled: !state.canRedo },
  ];
  return (
    <div role="toolbar" aria-label="Formatting" className="flex flex-wrap gap-0.5 border-b bg-muted/40 p-1">
      {tools.map((t) => (
        <Button key={t.label} type="button" size="icon" variant={t.on ? "secondary" : "ghost"} className="size-8" aria-label={t.label} aria-pressed={t.on} disabled={t.disabled} onClick={t.run}>
          <t.icon aria-hidden />
        </Button>
      ))}
    </div>
  );
}
