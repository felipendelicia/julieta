# Blog Julieta — Fase 3a: Lógica de contenido (data access · richtext · SEO) · Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development or superpowers:executing-plans. Steps use checkbox (`- [ ]`).

**Goal:** Construir la capa testeable que alimenta las páginas públicas: tipos de dominio, capa de acceso a datos (Supabase server client, solo `published` por RLS), renderer de rich text (Tiptap JSON → React, sin dependencia de DOM), utilidades SEO (duración ISO-8601, flatten de ingredientes) y el mapper a `Recipe` JSON-LD con `aggregateRating`. Más un dev-seed con recetas/posts de ejemplo para renderizar localmente.

**Architecture:** Páginas (Fase 3b) son Server Components que llaman a la capa de datos y pasan datos planos a componentes presentacionales testeables. Esta fase (3a) entrega esa capa de datos + utilidades puras (heavy TDD), sin UI. El rich text se renderiza con un walker propio Tiptap-JSON→React (cubre el subset que usamos) para evitar `@tiptap/html` (requiere DOM en runtime server).

**Tech Stack:** Next.js 16 (App Router), `@supabase/ssr` (ya cableado), TypeScript, Vitest + RTL. Tipos desde `lib/database.types.ts` (generado en Fase 2).

---

## File Structure

- `lib/data/types.ts` — interfaces de dominio (IngredientGroup, Step, RecipeDetail, RecipeCardData, PostData, Category, RatingAggregate) + parsers de jsonb.
- `lib/data/categories.ts` — `getCategories()`, `getCategoryBySlug(slug)`.
- `lib/data/recipes.ts` — `getRecipeCards(opts)`, `getRecipeBySlug(slug)`, `getRecipesByCategory(slug)`, `getFeaturedRecipe()`, `getRatingAggregate(recipeId)`.
- `lib/data/posts.ts` — `getPostCards(opts)`, `getPostBySlug(slug)`.
- `lib/richtext.tsx` — `RichText` component + `richTextToReact(doc)` walker (no DOM dep).
- `lib/seo/duration.ts` — `minutesToISO8601(min)`.
- `lib/seo/ingredients.ts` — `flattenIngredients(groups)` → `string[]`.
- `lib/seo/recipe-jsonld.ts` — `recipeToJsonLd(recipe, rating, siteUrl)`.
- `supabase/seed.sql` — dev-only sample recipes + posts (local `db reset`).
- Tests: `test/duration.test.ts`, `test/ingredients.test.ts`, `test/recipe-jsonld.test.ts`, `test/richtext.test.tsx`, `test/db/data-access.test.ts`.

> Domain note: `recipe.ingredients/steps/tips/intro` and `post.body/excerpt` are `jsonb` (typed `Json` in generated types). The data layer parses them into the domain interfaces; presentational code never touches raw `Json`.

---

## Task 1: Tipos de dominio + parsers

**Files:** Create `lib/data/types.ts`. Test: `test/ingredients.test.ts` will also cover the parser indirectly; this task adds a small direct test.

- [ ] **Step 1: Write `lib/data/types.ts`**

```ts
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
```

- [ ] **Step 2: Write a small test** `test/types.test.ts`

```ts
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
```

- [ ] **Step 3: Run** `npx vitest run test/types.test.ts` → after Task 2 creates `lib/richtext.tsx` the import resolves. NOTE: `types.ts` imports `JSONContent` from `lib/richtext`. Implement Task 2 BEFORE running this, or temporarily the type import will fail. **Do Task 2 first, then run this.** Expected: PASS (3 tests).

- [ ] **Step 4: Commit** (after Task 2 is in)
```bash
git add lib/data/types.ts test/types.test.ts
git commit -m "feat(data): add domain types and jsonb parsers"
```

---

## Task 2: Renderer de rich text (Tiptap JSON → React, sin DOM)

**Files:** Create `lib/richtext.tsx`. Test: `test/richtext.test.tsx`.

- [ ] **Step 1: Write the failing test** `test/richtext.test.tsx`

```tsx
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
```

- [ ] **Step 2: Run, verify FAIL** — `npx vitest run test/richtext.test.tsx` → FAIL (module missing).

- [ ] **Step 3: Implement `lib/richtext.tsx`**

```tsx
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
```

- [ ] **Step 4: Run, verify PASS** — `npx vitest run test/richtext.test.tsx` → PASS (2 tests). Then run `npx vitest run test/types.test.ts` (Task 1) → PASS.

- [ ] **Step 5: Commit**
```bash
git add lib/richtext.tsx test/richtext.test.tsx
git commit -m "feat(content): add DOM-free Tiptap JSON to React renderer"
```

---

## Task 3: SEO util — duración ISO-8601

**Files:** Create `lib/seo/duration.ts`. Test: `test/duration.test.ts`.

- [ ] **Step 1: Failing test** `test/duration.test.ts`
```ts
import { describe, it, expect } from "vitest";
import { minutesToISO8601 } from "@/lib/seo/duration";

describe("minutesToISO8601", () => {
  it("minutos simples", () => expect(minutesToISO8601(30)).toBe("PT30M"));
  it("horas exactas", () => expect(minutesToISO8601(120)).toBe("PT2H"));
  it("horas y minutos", () => expect(minutesToISO8601(95)).toBe("PT1H35M"));
  it("cero/invalid → null", () => {
    expect(minutesToISO8601(0)).toBeNull();
    expect(minutesToISO8601(null)).toBeNull();
    expect(minutesToISO8601(-5)).toBeNull();
  });
});
```
- [ ] **Step 2: Run, FAIL** — `npx vitest run test/duration.test.ts`.
- [ ] **Step 3: Implement** `lib/seo/duration.ts`
```ts
/** Minutes → ISO-8601 duration (e.g. 95 → "PT1H35M"). Returns null for non-positive/invalid. */
export function minutesToISO8601(min: number | null | undefined): string | null {
  if (typeof min !== "number" || !Number.isFinite(min) || min <= 0) return null;
  const total = Math.round(min);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `PT${h ? `${h}H` : ""}${m ? `${m}M` : ""}`;
}
```
- [ ] **Step 4: Run, PASS** — `npx vitest run test/duration.test.ts` (4 tests).
- [ ] **Step 5: Commit**
```bash
git add lib/seo/duration.ts test/duration.test.ts
git commit -m "feat(seo): add minutesToISO8601 duration helper"
```

---

## Task 4: SEO util — flatten de ingredientes

**Files:** Create `lib/seo/ingredients.ts`. Test: `test/ingredients.test.ts`.

- [ ] **Step 1: Failing test** `test/ingredients.test.ts`
```ts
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
```
- [ ] **Step 2: Run, FAIL**.
- [ ] **Step 3: Implement** `lib/seo/ingredients.ts`
```ts
import type { IngredientGroup, IngredientItem } from "@/lib/data/types";

export function formatIngredient(item: IngredientItem): string {
  const parts: string[] = [];
  if (item.qty != null) parts.push(String(item.qty));
  if (item.unit) parts.push(item.unit);
  parts.push(item.name);
  let line = parts.join(" ").trim();
  if (item.note) line += ` (${item.note})`;
  return line;
}

export function flattenIngredients(groups: IngredientGroup[]): string[] {
  return groups.flatMap((g) => g.items.map(formatIngredient));
}
```
- [ ] **Step 4: Run, PASS** (4 tests).
- [ ] **Step 5: Commit**
```bash
git add lib/seo/ingredients.ts test/ingredients.test.ts
git commit -m "feat(seo): add ingredient flattening helpers"
```

---

## Task 5: Mapper Recipe JSON-LD

**Files:** Create `lib/seo/recipe-jsonld.ts`. Test: `test/recipe-jsonld.test.ts`.

- [ ] **Step 1: Failing test** `test/recipe-jsonld.test.ts`
```ts
import { describe, it, expect } from "vitest";
import { recipeToJsonLd } from "@/lib/seo/recipe-jsonld";
import type { RecipeDetail, RatingAggregate } from "@/lib/data/types";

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
```
- [ ] **Step 2: Run, FAIL**.
- [ ] **Step 3: Implement** `lib/seo/recipe-jsonld.ts`
```ts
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
```
- [ ] **Step 4: Run, PASS** (2 tests).
- [ ] **Step 5: Commit**
```bash
git add lib/seo/recipe-jsonld.ts test/recipe-jsonld.test.ts
git commit -m "feat(seo): map recipe to schema.org Recipe JSON-LD"
```

---

## Task 6: Capa de acceso a datos

**Files:** Create `lib/data/categories.ts`, `lib/data/recipes.ts`, `lib/data/posts.ts`.

> These read via the server Supabase client (`@/lib/supabase/server`). RLS guarantees anon sees only `published`. Not unit-tested (need DB); covered by the DB test in Task 8 and tsc.

- [ ] **Step 1: `lib/data/categories.ts`**
```ts
import { createClient } from "@/lib/supabase/server";
import type { Category } from "./types";

export async function getCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("category")
    .select("id, slug, name, image, position")
    .order("position");
  if (error) throw error;
  return data ?? [];
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("category")
    .select("id, slug, name, image, position")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return data;
}
```

- [ ] **Step 2: `lib/data/recipes.ts`**
```ts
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
```

- [ ] **Step 3: `lib/data/posts.ts`**
```ts
import { createClient } from "@/lib/supabase/server";
import { asDoc, type PostCardData, type PostData } from "./types";

export async function getPostCards(opts: { limit?: number } = {}): Promise<PostCardData[]> {
  const supabase = await createClient();
  let q = supabase
    .from("post")
    .select("slug, title, cover_image, excerpt, published_at")
    .eq("published", true)
    .order("published_at", { ascending: false });
  if (opts.limit) q = q.limit(opts.limit);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []).map((p) => ({
    slug: p.slug,
    title: p.title,
    coverImage: p.cover_image,
    excerpt: p.excerpt,
    publishedAt: p.published_at,
  }));
}

export async function getPostBySlug(slug: string): Promise<PostData | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("post")
    .select("slug, title, cover_image, excerpt, body, tags, published_at")
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    slug: data.slug,
    title: data.title,
    coverImage: data.cover_image,
    excerpt: data.excerpt,
    body: asDoc(data.body),
    tags: data.tags ?? [],
    publishedAt: data.published_at,
  };
}

export async function getAllPostSlugs(): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("post").select("slug").eq("published", true);
  if (error) throw error;
  return (data ?? []).map((p) => p.slug);
}
```

- [ ] **Step 4: Typecheck** `npx tsc --noEmit`. Expected: clean. If the Supabase typed query builder complains about the nested `recipe_category(category(...))` select shape, adapt the row cast minimally (the `as unknown as CardRow` casts are there for this) and report what you changed.

- [ ] **Step 5: Commit**
```bash
git add lib/data/categories.ts lib/data/recipes.ts lib/data/posts.ts
git commit -m "feat(data): add categories/recipes/posts data-access layer"
```

---

## Task 7: Dev seed (recetas + posts de ejemplo)

**Files:** Create/append `supabase/seed.sql` (runs on local `db reset` only — NOT a migration, so it never deploys to prod).

- [ ] **Step 1: Write `supabase/seed.sql`**

```sql
-- DEV SEED (local only). Sample content so public pages render in development.
-- Idempotent-ish: clean prior sample rows by slug prefix, then insert.
delete from recipe where slug like 'demo-%';
delete from post where slug like 'demo-%';

with r as (
  insert into recipe (slug, title, byline, intro, hero_image, prep_min, cook_min, total_min, servings, difficulty, ingredients, steps, tips, meta_description, published, published_at)
  values
  (
    'demo-noquis-de-papa', 'Ñoquis de papa caseros', 'Julieta',
    '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Los ñoquis de la nonna, suaves y livianos. El secreto está en no pasarse de harina."}]}]}'::jsonb,
    'https://images.unsplash.com/photo-1587740896339-96bcb1c0d9d2?w=1200&q=80',
    30, 30, 60, 4, 'media',
    '[{"title":"Para los ñoquis","items":[{"qty":1,"unit":"kg","name":"papas"},{"qty":300,"unit":"g","name":"harina"},{"qty":1,"name":"huevo"},{"name":"sal","note":"a gusto"}]}]'::jsonb,
    '[{"order":1,"text":"Hervir las papas con piel hasta que estén tiernas. Pelar y pisar."},{"order":2,"text":"Mezclar con harina, huevo y sal hasta formar una masa lisa."},{"order":3,"text":"Armar los rollitos, cortar y marcar con un tenedor."},{"order":4,"text":"Hervir en agua con sal hasta que floten."}]'::jsonb,
    '["No amasar de más para que queden livianos."]'::jsonb,
    'Receta clásica de ñoquis de papa caseros, livianos y fáciles.',
    true, now() - interval '1 day'
  ),
  (
    'demo-tarta-de-manzana', 'Tarta de manzana', 'Julieta',
    '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Una tarta de manzana clásica, con masa quebrada y mucha canela."}]}]}'::jsonb,
    'https://images.unsplash.com/photo-1568571780765-9276ac8b75a2?w=1200&q=80',
    25, 45, 70, 8, 'facil',
    '[{"items":[{"qty":4,"name":"manzanas"},{"qty":200,"unit":"g","name":"harina"},{"qty":100,"unit":"g","name":"manteca"},{"qty":2,"unit":"cdas","name":"azúcar"},{"name":"canela","note":"a gusto"}]}]'::jsonb,
    '[{"order":1,"text":"Hacer la masa quebrada y enfriar 30 minutos."},{"order":2,"text":"Estirar, forrar el molde y rellenar con las manzanas en gajos."},{"order":3,"text":"Espolvorear azúcar y canela. Hornear 45 minutos."}]'::jsonb,
    '["Pincelar las manzanas con jugo de limón para que no se oxiden."]'::jsonb,
    'Tarta de manzana fácil con masa quebrada y canela.',
    true, now() - interval '2 days'
  ),
  (
    'demo-milanesas-al-horno', 'Milanesas al horno', 'Julieta',
    '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Crocantes por fuera, jugosas por dentro y mucho más livianas que las fritas."}]}]}'::jsonb,
    'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=1200&q=80',
    20, 25, 45, 4, 'facil',
    '[{"items":[{"qty":4,"name":"bifes de nalga"},{"qty":2,"name":"huevos"},{"qty":300,"unit":"g","name":"pan rallado"},{"name":"ajo y perejil","note":"a gusto"}]}]'::jsonb,
    '[{"order":1,"text":"Batir los huevos con ajo y perejil. Pasar los bifes por huevo y pan rallado."},{"order":2,"text":"Disponer en placa con un hilo de aceite. Hornear 25 minutos dando vuelta a la mitad."}]'::jsonb,
    '["Para extra crocancia, rociar con aceite en aerosol antes de hornear."]'::jsonb,
    'Milanesas al horno crocantes y livianas.',
    true, now() - interval '3 days'
  )
  returning id, slug
)
insert into recipe_category (recipe_id, category_id)
select r.id, c.id from r join category c on (
  (r.slug = 'demo-noquis-de-papa' and c.slug = 'pastas') or
  (r.slug = 'demo-tarta-de-manzana' and c.slug in ('dulces','panaderia')) or
  (r.slug = 'demo-milanesas-al-horno' and c.slug = 'carnes')
);

insert into post (slug, title, cover_image, excerpt, body, tags, published, published_at) values
(
  'demo-feria-de-verduras', 'Un sábado en la feria', 
  'https://images.unsplash.com/photo-1542838132-92c53300491e?w=1200&q=80',
  'Lo que encontré en la feria del barrio y qué voy a cocinar esta semana.',
  '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Hoy madrugué para ir a la feria. Tomates, albahaca y unas berenjenas hermosas."}]}]}'::jsonb,
  '{"mercado","temporada"}', true, now() - interval '1 day'
),
(
  'demo-mi-cocina', 'Cómo organizo mi cocina',
  'https://images.unsplash.com/photo-1556909212-d5b604d0c90d?w=1200&q=80',
  'Pequeños trucos para tener todo a mano y cocinar sin estrés.',
  '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Tener los ingredientes secos en frascos etiquetados me cambió la vida."}]}]}'::jsonb,
  '{"tips"}', true, now() - interval '4 days'
);
```

- [ ] **Step 2: Apply & verify**
```bash
supabase db reset
psql "$(supabase status -o json | python3 -c 'import sys,json;print(json.load(sys.stdin)["DB_URL"])')" -c "select count(*) from recipe where published; select count(*) from post where published; select count(*) from recipe_category;"
```
Expected: 3 recetas, 2 posts, ≥4 links de categoría.

- [ ] **Step 3: Commit**
```bash
git add supabase/seed.sql
git commit -m "chore(db): add dev seed with sample recipes and posts"
```

---

## Task 8: Test de integración de la capa de datos

**Files:** Create `test/db/data-access.test.ts`.

- [ ] **Step 1: Write the test**
```ts
import { describe, it, expect } from "vitest";
import { dbConfigured } from "./helpers";

// Data layer uses the SSR server client (next/headers cookies), which isn't available
// in plain node tests. So here we re-validate the same queries with a direct anon client,
// proving the SHAPE the data layer relies on (published-only, nested categories) works under RLS.
import { createClient } from "@supabase/supabase-js";

const d = describe.skipIf(!dbConfigured);

d("data-access shape (anon, RLS)", () => {
  const anon = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });

  it("trae recetas publicadas con categorías anidadas", async () => {
    const { data, error } = await anon
      .from("recipe")
      .select("slug, title, total_min, difficulty, recipe_category(category(slug, name))")
      .eq("published", true)
      .order("published_at", { ascending: false });
    expect(error).toBeNull();
    expect((data ?? []).length).toBeGreaterThanOrEqual(3);
    const noquis = (data ?? []).find((r) => r.slug === "demo-noquis-de-papa");
    expect(noquis).toBeTruthy();
    const cats = (noquis as any).recipe_category.map((rc: any) => rc.category.slug);
    expect(cats).toContain("pastas");
  });

  it("filtra por categoría", async () => {
    const { data, error } = await anon
      .from("recipe")
      .select("slug, recipe_category!inner(category!inner(slug))")
      .eq("published", true)
      .eq("recipe_category.category.slug", "carnes");
    expect(error).toBeNull();
    expect((data ?? []).some((r) => r.slug === "demo-milanesas-al-horno")).toBe(true);
  });

  it("trae posts publicados", async () => {
    const { data, error } = await anon.from("post").select("slug").eq("published", true);
    expect(error).toBeNull();
    expect((data ?? []).length).toBeGreaterThanOrEqual(2);
  });
});
```

- [ ] **Step 2: Run unit suite (no DB) stays green** — `npm test` → still 13+ prior + new pure tests (types, richtext, duration, ingredients, recipe-jsonld). Confirm all pass, `test/db` excluded.

- [ ] **Step 3: Run DB suite against local stack**
```bash
supabase start >/dev/null 2>&1
export SUPABASE_URL="$(supabase status -o json | python3 -c 'import sys,json;print(json.load(sys.stdin)["API_URL"])')"
export SUPABASE_ANON_KEY="$(supabase status -o json | python3 -c 'import sys,json;print(json.load(sys.stdin)["ANON_KEY"])')"
export SUPABASE_SERVICE_ROLE_KEY="$(supabase status -o json | python3 -c 'import sys,json;print(json.load(sys.stdin)["SERVICE_ROLE_KEY"])')"
npm run test:db
```
Expected: prior 4 RLS tests + 3 new data-access tests PASS.

- [ ] **Step 4: Commit**
```bash
git add test/db/data-access.test.ts
git commit -m "test(db): verify data-access query shapes under RLS"
```

---

## Self-Review

**Spec coverage (Fase 3a slice):** data layer (recipes/posts/categories + rating aggregate) ✅; rich text rendering for intro/body ✅; SEO building blocks (ISO durations, ingredient flatten, Recipe JSON-LD w/ aggregateRating) ✅; dev data to render pages ✅. Pages/components/sitemap/OG come in **Fase 3b**.

**Placeholder scan:** no TODO/TBD; full code + tests in every task.

**Type consistency:** domain types in `lib/data/types.ts` consumed consistently by data layer, ingredients/jsonld utils, and tests. `JSONContent` defined in `lib/richtext.tsx`, imported by `types.ts` (Task 2 must land before Task 1's test run — noted in Task 1 Step 3). `RecipeDetail`/`RatingAggregate` shapes match between `recipe-jsonld.ts` and `recipes.ts`.

**Known risks flagged:** the Supabase typed query-builder may not perfectly type the nested `recipe_category(category(...))` select; casts via `as unknown as CardRow` are intentional and Task 6 Step 4 says to adapt minimally + report. Unsplash hero URLs require `next.config` `remotePatterns` (added in Fase 3b before rendering with `next/image`).
