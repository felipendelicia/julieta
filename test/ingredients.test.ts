import { describe, it, expect } from "vitest";
import { flattenIngredients, formatIngredient } from "@/lib/seo/ingredients";
import type { IngredientGroup } from "@/lib/data/types";

describe("formatIngredient", () => {
  it("qty + unit + name", () => expect(formatIngredient({ qty: 200, unit: "g", name: "harina" })).toBe("200 g harina"));
  it("qty sin unit", () => expect(formatIngredient({ qty: 2, unit: null, name: "huevos" })).toBe("2 huevos"));
  it("sin qty (a gusto)", () => expect(formatIngredient({ name: "sal", note: "a gusto" })).toBe("sal (a gusto)"));
});

describe("flattenIngredients", () => {
  it("aplana grupos a líneas", () => {
    const groups: IngredientGroup[] = [
      { title: "Masa", items: [{ qty: 200, unit: "g", name: "harina" }, { qty: 2, name: "huevos" }] },
      { items: [{ name: "sal", note: "a gusto" }] },
    ];
    expect(flattenIngredients(groups)).toEqual(["200 g harina", "2 huevos", "sal (a gusto)"]);
  });
});
