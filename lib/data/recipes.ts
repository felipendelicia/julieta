import { createClient } from "@/lib/supabase/server";
import {
  asDoc,
  asIngredientGroups,
  asSteps,
  asTips,
  type RecipeCardData,
  type RecipeDetail,
  type RatingAggregate,
} from "./types";

const CARD_COLUMNS =
  "slug, title, hero_image, total_min, difficulty, recipe_category(category(slug, name))";

type CardRow = {
  slug: string;
  title: string;
  hero_image: string | null;
  total_min: number | null;
  difficulty: "facil" | "media" | "dificil";
  recipe_category: { category: { slug: string; name: string } | null }[];
};

function toCard(row: CardRow): RecipeCardData {
  return {
    slug: row.slug,
    title: row.title,
    heroImage: row.hero_image,
    totalMin: row.total_min,
    difficulty: row.difficulty,
    categories: row.recipe_category
      .map((rc) => rc.category)
      .filter((c): c is { slug: string; name: string } => c != null),
  };
}

export async function getRecipeCards(opts: { limit?: number } = {}): Promise<RecipeCardData[]> {
  const supabase = await createClient();
  let q = supabase
    .from("recipe")
    .select(CARD_COLUMNS)
    .eq("published", true)
    .order("published_at", { ascending: false });
  if (opts.limit) q = q.limit(opts.limit);
  const { data, error } = await q;
  if (error) throw error;
  return ((data ?? []) as unknown as CardRow[]).map(toCard);
}

export async function getFeaturedRecipe(): Promise<RecipeCardData | null> {
  const [first] = await getRecipeCards({ limit: 1 });
  return first ?? null;
}

export async function getRecipesByCategory(slug: string): Promise<RecipeCardData[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recipe")
    .select(`${CARD_COLUMNS}, recipe_category!inner(category!inner(slug, name))`)
    .eq("published", true)
    .eq("recipe_category.category.slug", slug)
    .order("published_at", { ascending: false });
  if (error) throw error;
  return ((data ?? []) as unknown as CardRow[]).map(toCard);
}

export async function getRecipeBySlug(slug: string): Promise<RecipeDetail | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recipe")
    .select(
      "slug, title, byline, intro, hero_image, prep_min, cook_min, total_min, servings, difficulty, ingredients, steps, tips, meta_description, published_at, recipe_category(category(slug, name))",
    )
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as unknown as CardRow & {
    byline: string;
    intro: unknown;
    prep_min: number | null;
    cook_min: number | null;
    servings: number | null;
    ingredients: unknown;
    steps: unknown;
    tips: unknown;
    meta_description: string | null;
    published_at: string | null;
  };
  return {
    ...toCard(row),
    byline: row.byline,
    intro: asDoc(row.intro),
    prepMin: row.prep_min,
    cookMin: row.cook_min,
    servings: row.servings,
    ingredients: asIngredientGroups(row.ingredients),
    steps: asSteps(row.steps),
    tips: asTips(row.tips),
    metaDescription: row.meta_description,
    publishedAt: row.published_at,
  };
}

export async function getAllRecipeSlugs(): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("recipe").select("slug").eq("published", true);
  if (error) throw error;
  return (data ?? []).map((r) => r.slug);
}

export async function getRatingAggregate(recipeId: string): Promise<RatingAggregate> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("rating").select("stars").eq("recipe_id", recipeId);
  if (error) throw error;
  const rows = data ?? [];
  if (rows.length === 0) return { avg: 0, count: 0 };
  const sum = rows.reduce((acc, r) => acc + r.stars, 0);
  return { avg: Math.round((sum / rows.length) * 10) / 10, count: rows.length };
}
