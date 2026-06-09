import { describe, it, expect } from "vitest";
import { anonClient, dbConfigured } from "./helpers";

// The data layer uses the SSR server client (next/headers cookies), which isn't
// available in plain node tests. So here we re-validate the same queries with a
// direct anon client, proving the SHAPE the data layer relies on (published-only,
// nested categories) works under RLS.

const d = describe.skipIf(!dbConfigured);

d("data-access shape (anon, RLS)", () => {
  const anon = dbConfigured ? anonClient() : (null as any);

  it("trae recetas publicadas con categorías anidadas", async () => {
    const { data, error } = await anon
      .from("recipe")
      .select("slug, title, total_min, difficulty, recipe_category(category(slug, name))")
      .eq("published", true)
      .order("published_at", { ascending: false });
    expect(error).toBeNull();
    expect((data ?? []).length).toBeGreaterThanOrEqual(3);
    const noquis = (data ?? []).find((r: any) => r.slug === "demo-noquis-de-papa");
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
    expect((data ?? []).some((r: any) => r.slug === "demo-milanesas-al-horno")).toBe(true);
  });

  it("trae posts publicados", async () => {
    const { data, error } = await anon.from("post").select("slug").eq("published", true);
    expect(error).toBeNull();
    expect((data ?? []).length).toBeGreaterThanOrEqual(2);
  });
});
