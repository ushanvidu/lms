import { z } from "zod";
import type { TiptapDoc, TiptapMark, TiptapNode } from "@/lib/rich-text/doc";

/**
 * Tiptap JSON accepted from the post editor. Only the nodes and marks that
 * lib/rich-text/render.tsx renders are allowed; attributes are reduced to the few that matter
 * (heading level, link href). Anything else is rejected, so stored posts stay small and the
 * renderer's whitelist is the second line of defence, not the only one.
 */

const NODE_TYPES = ["paragraph", "heading", "bulletList", "orderedList", "listItem", "blockquote", "hardBreak", "horizontalRule", "text"] as const;
const MARK_TYPES = ["bold", "italic", "underline", "strike", "code", "link"] as const;
const MAX_NODES = 5000;
const MAX_TEXT = 100_000;

const markSchema: z.ZodType<TiptapMark> = z
  .object({
    type: z.enum(MARK_TYPES),
    attrs: z.record(z.string(), z.unknown()).optional(),
  })
  .transform((m): TiptapMark => {
    if (m.type !== "link") return { type: m.type };
    const href = typeof m.attrs?.href === "string" ? m.attrs.href.trim().slice(0, 2000) : "";
    return { type: "link", attrs: { href } };
  });

const nodeSchema: z.ZodType<TiptapNode> = z.lazy(() =>
  z
    .object({
      type: z.enum(NODE_TYPES),
      attrs: z.record(z.string(), z.unknown()).optional(),
      content: z.array(nodeSchema).max(MAX_NODES).optional(),
      text: z.string().max(MAX_TEXT).optional(),
      marks: z.array(markSchema).max(10).optional(),
    })
    .transform((n): TiptapNode => {
      const out: TiptapNode = { type: n.type };
      if (n.type === "heading") out.attrs = { level: Number(n.attrs?.level) >= 3 ? 3 : 2 };
      if (n.type === "orderedList" && typeof n.attrs?.start === "number") out.attrs = { start: Math.max(1, Math.floor(n.attrs.start)) };
      if (n.content?.length) out.content = n.content;
      if (n.type === "text") out.text = n.text ?? "";
      if (n.marks?.length) out.marks = n.marks;
      return out;
    }),
);

export const tiptapDocSchema: z.ZodType<TiptapDoc> = z
  .object({ type: z.literal("doc"), content: z.array(nodeSchema).max(MAX_NODES) })
  .transform((d): TiptapDoc => ({ type: "doc", content: d.content }))
  .refine((d) => countNodes(d.content) <= MAX_NODES, "The post is too long");

function countNodes(nodes: TiptapNode[] | undefined): number {
  return (nodes ?? []).reduce((n, node) => n + 1 + countNodes(node.content), 0);
}

/** True when a doc has no visible text (an empty editor still holds one empty paragraph). */
export function isEmptyDoc(doc: TiptapDoc | null | undefined): boolean {
  const hasText = (nodes: TiptapNode[] | undefined): boolean => (nodes ?? []).some((n) => (n.type === "text" && Boolean(n.text?.trim())) || n.type === "horizontalRule" || hasText(n.content));
  return !doc || !hasText(doc.content);
}
