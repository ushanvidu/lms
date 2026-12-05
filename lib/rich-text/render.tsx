import type { ReactNode } from "react";
import type { TiptapMark, TiptapNode } from "@/lib/rich-text/doc";

/**
 * Server renderer for Tiptap JSON (posts). Safe by construction: only whitelisted node and mark
 * types become elements, text is escaped by React, there is no dangerouslySetInnerHTML, and links
 * must be http(s), mailto: or tel:. Unknown nodes render their children (or nothing).
 * Headings in a post start at h2, since the post title is the page's only h1.
 */

const SAFE_HREF = /^(https?:\/\/|mailto:|tel:)/i;

export function safeHref(href: unknown): string | null {
  return typeof href === "string" && SAFE_HREF.test(href.trim()) ? href.trim() : null;
}

function applyMarks(text: ReactNode, marks: TiptapMark[] | undefined, key: string): ReactNode {
  return (marks ?? []).reduce<ReactNode>((child, mark, i) => {
    const k = `${key}-m${i}`;
    switch (mark.type) {
      case "bold":
        return <strong key={k}>{child}</strong>;
      case "italic":
        return <em key={k}>{child}</em>;
      case "underline":
        return <u key={k}>{child}</u>;
      case "strike":
        return <s key={k}>{child}</s>;
      case "code":
        return <code key={k}>{child}</code>;
      case "link": {
        const href = safeHref(mark.attrs?.href);
        if (!href) return child;
        const external = href.startsWith("http");
        return (
          <a key={k} href={href} {...(external ? { rel: "noopener noreferrer nofollow", target: "_blank" } : {})} className="underline underline-offset-2">
            {child}
          </a>
        );
      }
      default:
        return child;
    }
  }, text);
}

function renderNodes(nodes: TiptapNode[] | undefined, key: string): ReactNode[] {
  return (nodes ?? []).map((node, i) => renderNode(node, `${key}-${i}`));
}

function renderNode(node: TiptapNode, key: string): ReactNode {
  const children = () => renderNodes(node.content, key);
  switch (node.type) {
    case "text":
      return applyMarks(node.text ?? "", node.marks, key);
    case "paragraph":
      return <p key={key}>{children()}</p>;
    case "heading": {
      const level = Number(node.attrs?.level);
      return level >= 3 ? <h3 key={key}>{children()}</h3> : <h2 key={key}>{children()}</h2>;
    }
    case "bulletList":
      return <ul key={key}>{children()}</ul>;
    case "orderedList":
      return <ol key={key}>{children()}</ol>;
    case "listItem":
      return <li key={key}>{children()}</li>;
    case "blockquote":
      return <blockquote key={key}>{children()}</blockquote>;
    case "hardBreak":
      return <br key={key} />;
    case "horizontalRule":
      return <hr key={key} />;
    default:
      return node.content ? <span key={key}>{children()}</span> : null;
  }
}

export function RichText({ doc, className }: { doc: { content?: TiptapNode[] } | undefined; className?: string }) {
  if (!doc?.content?.length) return null;
  return <div className={className}>{renderNodes(doc.content, "n")}</div>;
}
