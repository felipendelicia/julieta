import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { RichText, type JSONContent } from "@/lib/richtext";

const doc: JSONContent = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Título" }] },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Hola " },
        { type: "text", text: "mundo", marks: [{ type: "bold" }] },
      ],
    },
    {
      type: "bulletList",
      content: [
        { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "uno" }] }] },
        { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "dos" }] }] },
      ],
    },
  ],
};

describe("RichText", () => {
  it("renderiza headings, párrafos, negrita y listas", () => {
    render(<RichText doc={doc} />);
    expect(screen.getByRole("heading", { level: 2, name: "Título" })).toBeInTheDocument();
    expect(screen.getByText("mundo").tagName).toBe("STRONG");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });
  it("no rompe con doc vacío", () => {
    const { container } = render(<RichText doc={{ type: "doc", content: [] }} />);
    expect(container).toBeTruthy();
  });
});
