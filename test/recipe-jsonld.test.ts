import { describe, it, expect } from "vitest";
import { recipeToJsonLd } from "@/lib/seo/recipe-jsonld";
import type { RecipeDetail } from "@/lib/data/types";

const recipe: RecipeDetail = {
  slug: "noquis",
  title: "Ñoquis de papa",
  heroImage: "https://img/h.jpg",
  totalMin: 60,
  difficulty: "media",
  categories: [{ slug: "pastas", name: "Pastas" }],
  byline: "Julieta",
  intro: { type: "doc", content: [] },
  prepMin: 30,
  cookMin: 30,
  servings: 4,
  ingredients: [{ items: [{ qty: 1, unit: "kg", name: "papa" }] }],
  steps: [{ order: 1, text: "Hervir" }, { order: 2, text: "Amasar" }],
  tips: ["No pasarse de harina"],
  metaDescription: "Receta clásica",
  publishedAt: "2026-01-01T00:00:00Z",
};

describe("recipeToJsonLd", () => {
  it("mapea campos clave", () => {
    const ld = recipeToJsonLd(recipe, { avg: 0, count: 0 }, "https://julieta.com");
    expect(ld["@type"]).toBe("Recipe");
    expect(ld.name).toBe("Ñoquis de papa");
    expect(ld.recipeYield).toBe("4");
    expect(ld.prepTime).toBe("PT30M");
    expect(ld.totalTime).toBe("PT1H");
    expect(ld.recipeIngredient).toEqual(["1 kg papa"]);
    expect(ld.recipeInstructions).toHaveLength(2);
    expect(ld.recipeInstructions[0]).toMatchObject({ "@type": "HowToStep", text: "Hervir" });
    expect(ld.recipeCategory).toBe("Pastas");
    expect(ld.author).toMatchObject({ "@type": "Person", name: "Julieta" });
    expect(ld.image).toEqual(["https://img/h.jpg"]);
    expect(ld.aggregateRating).toBeUndefined();
  });
  it("incluye aggregateRating si hay votos", () => {
    const ld = recipeToJsonLd(recipe, { avg: 4.5, count: 12 }, "https://julieta.com");
    expect(ld.aggregateRating).toMatchObject({
      "@type": "AggregateRating",
      ratingValue: 4.5,
      reviewCount: 12,
    });
  });
});
