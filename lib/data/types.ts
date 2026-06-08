import type { JSONContent } from "@/lib/richtext";

export interface IngredientItem {
  qty?: number | null;
  unit?: string | null;
  name: string;
  note?: string;
}
export interface IngredientGroup {
  title?: string;
  items: IngredientItem[];
}
export interface Step {
  order: number;
  text: string;
  image?: string | null;
}
export interface Category {
  id: string;
  slug: string;
  name: string;
  image: string | null;
  position: number;
}
export interface RatingAggregate {
  avg: number;
  count: number;
}
export type Difficulty = "facil" | "media" | "dificil";

/** Card shape for grids/listings. */
export interface RecipeCardData {
  slug: string;
  title: string;
  heroImage: string | null;
  totalMin: number | null;
  difficulty: Difficulty;
  categories: { slug: string; name: string }[];
}

/** Full recipe for the detail page. */
export interface RecipeDetail extends RecipeCardData {
  byline: string;
  intro: JSONContent;
  prepMin: number | null;
  cookMin: number | null;
  servings: number | null;
  ingredients: IngredientGroup[];
  steps: Step[];
  tips: string[];
  metaDescription: string | null;
  publishedAt: string | null;
}

export interface PostCardData {
  slug: string;
  title: string;
  coverImage: string | null;
  excerpt: string | null;
  publishedAt: string | null;
}
export interface PostData extends PostCardData {
  body: JSONContent;
  tags: string[];
}

/** Safe parsers from jsonb (`unknown`) to domain shapes with fallbacks. */
export function asIngredientGroups(v: unknown): IngredientGroup[] {
  return Array.isArray(v) ? (v as IngredientGroup[]) : [];
}
export function asSteps(v: unknown): Step[] {
  return Array.isArray(v) ? (v as Step[]) : [];
}
export function asTips(v: unknown): string[] {
  return Array.isArray(v) ? (v as string[]) : [];
}
export function asDoc(v: unknown): JSONContent {
  return v && typeof v === "object" && "type" in (v as object)
    ? (v as JSONContent)
    : { type: "doc", content: [] };
}
