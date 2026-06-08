import React from "react";

export interface Mark {
  type: string;
  attrs?: Record<string, unknown>;
}
export interface JSONContent {
  type: string;
  attrs?: Record<string, unknown>;
  content?: JSONContent[];
  marks?: Mark[];
  text?: string;
}

function applyMarks(text: string, marks: Mark[] | undefined, key: number): React.ReactNode {
  if (!marks || marks.length === 0) return text;
  return marks.reduce<React.ReactNode>((acc, mark, i) => {
    const k = `${key}-${i}`;
    switch (mark.type) {
      case "bold":
        return <strong key={k}>{acc}</strong>;
      case "italic":
        return <em key={k}>{acc}</em>;
      case "strike":
        return <s key={k}>{acc}</s>;
      case "code":
        return <code key={k}>{acc}</code>;
      case "link": {
        const href = (mark.attrs?.href as string) ?? "#";
        return (
          <a key={k} href={href} rel="noopener noreferrer">
            {acc}
          </a>
        );
      }
      default:
        return acc;
    }
  }, text);
}

function renderNode(node: JSONContent, key: number): React.ReactNode {
  switch (node.type) {
    case "text":
      return <React.Fragment key={key}>{applyMarks(node.text ?? "", node.marks, key)}</React.Fragment>;
    case "paragraph":
      return <p key={key}>{renderChildren(node)}</p>;
    case "heading": {
      const level = Math.min(Math.max(Number(node.attrs?.level ?? 2), 1), 6);
      const Tag = `h${level}` as keyof React.JSX.IntrinsicElements;
      return <Tag key={key}>{renderChildren(node)}</Tag>;
    }
    case "bulletList":
      return <ul key={key}>{renderChildren(node)}</ul>;
    case "orderedList":
      return <ol key={key}>{renderChildren(node)}</ol>;
    case "listItem":
      return <li key={key}>{renderChildren(node)}</li>;
    case "blockquote":
      return <blockquote key={key}>{renderChildren(node)}</blockquote>;
    case "hardBreak":
      return <br key={key} />;
    case "horizontalRule":
      return <hr key={key} />;
    default:
      // Unknown block: render its children transparently.
      return <React.Fragment key={key}>{renderChildren(node)}</React.Fragment>;
  }
}

function renderChildren(node: JSONContent): React.ReactNode {
  return (node.content ?? []).map((child, i) => renderNode(child, i));
}

export function richTextToReact(doc: JSONContent): React.ReactNode {
  return renderChildren(doc);
}

export function RichText({ doc, className }: { doc: JSONContent; className?: string }) {
  return <div className={className}>{richTextToReact(doc)}</div>;
}
