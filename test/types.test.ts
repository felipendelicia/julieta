import { describe, it, expect } from "vitest";
import { asIngredientGroups, asSteps, asTips, asDoc } from "@/lib/data/types";

describe("jsonb parsers", () => {
  it("devuelve [] para no-arrays", () => {
    expect(asIngredientGroups(null)).toEqual([]);
    expect(asSteps(undefined)).toEqual([]);
    expect(asTips("x")).toEqual([]);
  });
  it("pasa arrays/objetos válidos", () => {
    const g = [{ items: [{ name: "harina" }] }];
    expect(asIngredientGroups(g)).toEqual(g);
    expect(asDoc({ type: "doc", content: [] })).toEqual({ type: "doc", content: [] });
  });
  it("asDoc cae a doc vacío para basura", () => {
    expect(asDoc(null)).toEqual({ type: "doc", content: [] });
  });
});
