/**
 * Minimal Tiptap/ProseMirror JSON types. The editor (phase 6) and the server renderer
 * (phase 3) share these; sanitising happens at render time.
 */
export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

export type TiptapMark = { type: string; attrs?: { [key: string]: JsonValue } };
export type TiptapNode = {
  type: string;
  attrs?: { [key: string]: JsonValue };
  content?: TiptapNode[];
  text?: string;
  marks?: TiptapMark[];
};
export type TiptapDoc = { type: "doc"; content: TiptapNode[] };

/** Build a doc of plain paragraphs (seed data, migrations from plain text). */
export function paragraphsToDoc(paragraphs: readonly string[]): TiptapDoc {
  return {
    type: "doc",
    content: paragraphs.map((text) => ({ type: "paragraph", content: [{ type: "text", text }] })),
  };
}
