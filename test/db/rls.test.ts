import { describe, it, expect, beforeAll } from "vitest";
import { anonClient, serviceClient, dbConfigured } from "./helpers";

const d = describe.skipIf(!dbConfigured);

d("RLS + RPCs", () => {
  const svc = dbConfigured ? serviceClient() : (null as any);
  const anon = dbConfigured ? anonClient() : (null as any);
  let publishedId = "";
  const ipHash = "test-ip-hash";
  const email = `test+${Date.now()}@example.com`;

  beforeAll(async () => {
    // limpiar restos de corridas previas
    await svc.from("rating").delete().eq("ip_hash", ipHash);
    await svc.from("recipe").delete().like("slug", "rls-test-%");

    const { data: pub } = await svc
      .from("recipe")
      .insert({ slug: "rls-test-pub", title: "Pub", published: true })
      .select("id")
      .single();
    publishedId = pub!.id;

    await svc
      .from("recipe")
      .insert({ slug: "rls-test-draft", title: "Draft", published: false });
  });

  it("anon lee recetas publicadas pero no borradores", async () => {
    const { data } = await anon.from("recipe").select("slug");
    const slugs = (data ?? []).map((r: { slug: string }) => r.slug);
    expect(slugs).toContain("rls-test-pub");
    expect(slugs).not.toContain("rls-test-draft");
  });

  it("anon no puede insertar recetas (RLS)", async () => {
    const { error } = await anon
      .from("recipe")
      .insert({ slug: "rls-test-hack", title: "Hack" });
    expect(error).not.toBeNull();
  });

  it("rate_recipe inserta y dedupea por ip_hash", async () => {
    await anon.rpc("rate_recipe", {
      p_recipe_id: publishedId,
      p_stars: 4,
      p_ip_hash: ipHash,
    });
    await anon.rpc("rate_recipe", {
      p_recipe_id: publishedId,
      p_stars: 2,
      p_ip_hash: ipHash,
    });
    const { data } = await svc
      .from("rating")
      .select("stars")
      .eq("recipe_id", publishedId)
      .eq("ip_hash", ipHash);
    expect(data).toHaveLength(1);
    expect(data![0].stars).toBe(2); // el upsert dejó el último valor
  });

  it("subscribe inserta y es idempotente; emails ocultos a anon", async () => {
    await anon.rpc("subscribe", { p_email: email, p_source: "test" });
    await anon.rpc("subscribe", { p_email: email, p_source: "test" });
    const { data: svcRows } = await svc
      .from("subscriber")
      .select("email")
      .eq("email", email);
    expect(svcRows).toHaveLength(1);

    const { data: anonRows } = await anon.from("subscriber").select("email");
    expect(anonRows ?? []).toHaveLength(0); // RLS oculta emails a anon
  });
});
