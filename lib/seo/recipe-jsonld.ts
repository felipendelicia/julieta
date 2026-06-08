import type { RecipeDetail, RatingAggregate } from "@/lib/data/types";
import { minutesToISO8601 } from "./duration";
import { flattenIngredients } from "./ingredients";

export interface RecipeJsonLd {
  "@context": "https://schema.org";
  "@type": "Recipe";
  name: string;
  description?: string;
  image?: string[];
  author: { "@type": "Person"; name: string };
  datePublished?: string;
  prepTime?: string;
  cookTime?: string;
  totalTime?: string;
  recipeYield?: string;
  recipeCategory?: string;
  recipeIngredient: string[];
  recipeInstructions: { "@type": "HowToStep"; text: string }[];
  aggregateRating?: { "@type": "AggregateRating"; ratingValue: number; reviewCount: number };
}

export function recipeToJsonLd(
  recipe: RecipeDetail,
  rating: RatingAggregate,
  siteUrl: string,
): RecipeJsonLd {
  const ld: RecipeJsonLd = {
    "@context": "https://schema.org",
    "@type": "Recipe",
    name: recipe.title,
    author: { "@type": "Person", name: recipe.byline },
    recipeIngredient: flattenIngredients(recipe.ingredients),
    recipeInstructions: recipe.steps
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((s) => ({ "@type": "HowToStep", text: s.text })),
  };
  if (recipe.metaDescription) ld.description = recipe.metaDescription;
  if (recipe.heroImage) ld.image = [recipe.heroImage];
  if (recipe.publishedAt) ld.datePublished = recipe.publishedAt;
  const prep = minutesToISO8601(recipe.prepMin);
  const cook = minutesToISO8601(recipe.cookMin);
  const total = minutesToISO8601(recipe.totalMin);
  if (prep) ld.prepTime = prep;
  if (cook) ld.cookTime = cook;
  if (total) ld.totalTime = total;
  if (recipe.servings != null) ld.recipeYield = String(recipe.servings);
  if (recipe.categories[0]) ld.recipeCategory = recipe.categories[0].name;
  if (rating.count > 0) {
    ld.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: rating.avg,
      reviewCount: rating.count,
    };
  }
  // siteUrl reserved for future @id/url fields
  void siteUrl;
  return ld;
}
