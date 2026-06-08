# Blog Julieta — Fase 2: Datos (schema · RLS · seed) · Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Definir el modelo de datos en Postgres vía migraciones Supabase (tablas, enum, triggers, RPCs anónimas, RLS), seedear las 6 categorías, generar tipos TypeScript, y verificar las políticas RLS + RPCs contra un stack Supabase **local** (Docker).

**Architecture:** Migraciones SQL versionadas en `supabase/migrations/`. Lectura pública restringida por RLS a filas `published`. Escrituras solo para usuario autenticado (Juli). Inserts anónimos (rating, subscriber) **no** son directos: pasan por funciones `security definer` (`rate_recipe`, `subscribe`) con validación + dedup, expuestas a `anon`. Tipos TS generados desde el schema local. Tests de integración con `@supabase/supabase-js` contra `supabase start`, en una suite aparte (`npm run test:db`) para no acoplar el unit suite (`npm test`) a Docker.

**Tech Stack:** Supabase CLI (local Postgres+Auth+Storage en Docker), Postgres 15+, `@supabase/supabase-js`, Vitest.

---

## File Structure

- `supabase/config.toml` — generado por `supabase init`.
- `supabase/migrations/<ts>_base.sql` — enum `difficulty` + función `set_updated_at`.
- `supabase/migrations/<ts>_core_content.sql` — `category`, `recipe`, `recipe_category`, `post`.
- `supabase/migrations/<ts>_engagement.sql` — `rating`, `subscriber`, RPCs `rate_recipe`/`subscribe`.
- `supabase/migrations/<ts>_rls.sql` — RLS + policies de todas las tablas.
- `supabase/migrations/<ts>_seed_categories.sql` — las 6 categorías (idempotente).
- `lib/database.types.ts` — tipos generados (`supabase gen types`).
- `vitest.db.config.ts` — config de la suite de integración DB (include solo `test/db/**`).
- `vitest.config.ts` — modificar para excluir `test/db/**` del unit suite.
- `test/db/helpers.ts` — crea clientes anon/service desde env.
- `test/db/rls.test.ts` — tests RLS + RPCs.
- `package.json` — script `test:db`.

> **Nota de migraciones:** usar `supabase migration new <nombre>` para crear el archivo con timestamp, luego pegar el SQL en el archivo creado. No inventar el timestamp a mano.

---

## Task 1: Inicializar Supabase local + migración base

**Files:**
- Create: `supabase/config.toml` (vía `supabase init`)
- Create: `supabase/migrations/<ts>_base.sql`

- [ ] **Step 1: Inicializar Supabase en el repo**

```bash
cd /home/felipe/Documents/Repositories/juli-temp
supabase init
```
Si pregunta por generar settings de VS Code/Deno, responder no. Resultado: dir `supabase/` con `config.toml`.

- [ ] **Step 2: Arrancar el stack local**

```bash
supabase start
```
Expected: descarga imágenes (primera vez, lento) y arranca. Al terminar imprime `API URL`, `anon key`, `service_role key`. Si Docker no está disponible → STOP, reportar BLOCKED.

- [ ] **Step 3: Crear la migración base**

```bash
supabase migration new base
```
Pegar en el archivo creado (`supabase/migrations/<ts>_base.sql`):

```sql
-- Enum de dificultad
create type difficulty as enum ('facil', 'media', 'dificil');

-- Trigger genérico para updated_at
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
```

- [ ] **Step 4: Aplicar migraciones al stack local**

```bash
supabase db reset
```
Expected: corre todas las migraciones desde cero sin error. (`db reset` recrea la DB local y aplica migraciones + seed.)

- [ ] **Step 5: Commit**

```bash
git add supabase/config.toml supabase/migrations
git commit -m "feat(db): init supabase, add difficulty enum and updated_at trigger"
```

---

## Task 2: Tablas de contenido core

**Files:**
- Create: `supabase/migrations/<ts>_core_content.sql`

- [ ] **Step 1: Crear la migración**

```bash
supabase migration new core_content
```
Pegar el SQL:

```sql
-- Categorías (6 fijas; se seedean en otra migración)
create table category (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  image text,
  position int not null default 0,
  created_at timestamptz not null default now()
);

-- Recetas
create table recipe (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  byline text not null default 'Julieta',
  intro jsonb not null default '{}'::jsonb,
  hero_image text,
  prep_min int,
  cook_min int,
  total_min int,
  servings int,
  difficulty difficulty not null default 'facil',
  ingredients jsonb not null default '[]'::jsonb,
  steps jsonb not null default '[]'::jsonb,
  tips jsonb not null default '[]'::jsonb,
  meta_description text,
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger recipe_set_updated_at
  before update on recipe
  for each row execute function set_updated_at();
create index recipe_published_idx on recipe (published, published_at desc);

-- Relación receta <-> categoría (M:N)
create table recipe_category (
  recipe_id uuid not null references recipe(id) on delete cascade,
  category_id uuid not null references category(id) on delete cascade,
  primary key (recipe_id, category_id)
);
create index recipe_category_category_idx on recipe_category (category_id);

-- Posts del día a día
create table post (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  cover_image text,
  excerpt text,
  body jsonb not null default '{}'::jsonb,
  tags text[] not null default '{}',
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger post_set_updated_at
  before update on post
  for each row execute function set_updated_at();
create index post_published_idx on post (published, published_at desc);
```

- [ ] **Step 2: Aplicar**

```bash
supabase db reset
```
Expected: sin errores; las 4 tablas se crean.

- [ ] **Step 3: Verificar tablas**

```bash
supabase db reset >/dev/null 2>&1; psql "$(supabase status -o json | python3 -c 'import sys,json;print(json.load(sys.stdin)["DB_URL"])')" -c "\dt public.*"
```
Expected: lista incluye `category`, `recipe`, `recipe_category`, `post`. (Si el campo JSON no es `DB_URL`, ajustar al nombre real que devuelva `supabase status -o json`.)

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations
git commit -m "feat(db): add core content tables (category, recipe, recipe_category, post)"
```

---

## Task 3: Tablas de engagement + RPCs anónimas

**Files:**
- Create: `supabase/migrations/<ts>_engagement.sql`

- [ ] **Step 1: Crear la migración**

```bash
supabase migration new engagement
```
Pegar:

```sql
-- Ratings (★ anónimos, dedup por ip_hash)
create table rating (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references recipe(id) on delete cascade,
  stars int not null check (stars between 1 and 5),
  ip_hash text not null,
  created_at timestamptz not null default now(),
  unique (recipe_id, ip_hash)
);
create index rating_recipe_idx on rating (recipe_id);

-- Suscriptores del newsletter
create table subscriber (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  source text,
  created_at timestamptz not null default now()
);

-- RPC anónima: ratear una receta (security definer; upsert para re-ratear)
create or replace function rate_recipe(p_recipe_id uuid, p_stars int, p_ip_hash text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_stars < 1 or p_stars > 5 then
    raise exception 'stars out of range';
  end if;
  if not exists (select 1 from recipe where id = p_recipe_id and published) then
    raise exception 'recipe not found or not published';
  end if;
  insert into rating (recipe_id, stars, ip_hash)
  values (p_recipe_id, p_stars, p_ip_hash)
  on conflict (recipe_id, ip_hash)
  do update set stars = excluded.stars, created_at = now();
end;
$$;

-- RPC anónima: suscribirse (security definer; idempotente)
create or replace function subscribe(p_email text, p_source text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if position('@' in p_email) = 0 then
    raise exception 'invalid email';
  end if;
  insert into subscriber (email, source)
  values (lower(trim(p_email)), p_source)
  on conflict (email) do nothing;
end;
$$;

-- Solo exponer las RPCs (no acceso directo a las tablas para anon)
revoke all on function rate_recipe(uuid, int, text) from public;
revoke all on function subscribe(text, text) from public;
grant execute on function rate_recipe(uuid, int, text) to anon, authenticated;
grant execute on function subscribe(text, text) to anon, authenticated;
```

- [ ] **Step 2: Aplicar**

```bash
supabase db reset
```
Expected: sin errores.

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations
git commit -m "feat(db): add rating/subscriber tables and anon RPCs (rate_recipe, subscribe)"
```

---

## Task 4: RLS + policies

**Files:**
- Create: `supabase/migrations/<ts>_rls.sql`

- [ ] **Step 1: Crear la migración**

```bash
supabase migration new rls
```
Pegar:

```sql
alter table category enable row level security;
alter table recipe enable row level security;
alter table recipe_category enable row level security;
alter table post enable row level security;
alter table rating enable row level security;
alter table subscriber enable row level security;

-- category: lectura pública, escritura autenticada
create policy category_read on category for select using (true);
create policy category_write on category for all to authenticated using (true) with check (true);

-- recipe: anon lee solo publicadas; autenticado (Juli) acceso total
create policy recipe_read_published on recipe for select using (published = true);
create policy recipe_auth_all on recipe for all to authenticated using (true) with check (true);

-- recipe_category: anon lee solo links de recetas publicadas; autenticado total
create policy rc_read on recipe_category for select using (
  exists (select 1 from recipe r where r.id = recipe_id and r.published)
);
create policy rc_auth_all on recipe_category for all to authenticated using (true) with check (true);

-- post: igual que recipe
create policy post_read_published on post for select using (published = true);
create policy post_auth_all on post for all to authenticated using (true) with check (true);

-- rating: lectura pública (para promedios); sin insert directo anon (via RPC); autenticado total
create policy rating_read on rating for select using (true);
create policy rating_auth_all on rating for all to authenticated using (true) with check (true);

-- subscriber: sin select anon (emails privados); sin insert directo anon (via RPC); autenticado total
create policy subscriber_auth_all on subscriber for all to authenticated using (true) with check (true);
```

- [ ] **Step 2: Aplicar**

```bash
supabase db reset
```
Expected: sin errores.

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations
git commit -m "feat(db): enable RLS and add policies for all tables"
```

---

## Task 5: Seed de las 6 categorías

**Files:**
- Create: `supabase/migrations/<ts>_seed_categories.sql`

- [ ] **Step 1: Crear la migración**

```bash
supabase migration new seed_categories
```
Pegar (idempotente, así también sirve en prod):

```sql
insert into category (slug, name, position) values
  ('entradas', 'Entradas', 1),
  ('pastas', 'Pastas', 2),
  ('carnes', 'Carnes', 3),
  ('vegetariano', 'Vegetariano', 4),
  ('dulces', 'Dulces', 5),
  ('panaderia', 'Panadería', 6)
on conflict (slug) do nothing;
```

- [ ] **Step 2: Aplicar y verificar**

```bash
supabase db reset
psql "$(supabase status -o json | python3 -c 'import sys,json;print(json.load(sys.stdin)["DB_URL"])')" -c "select slug, name, position from category order by position;"
```
Expected: 6 filas en orden Entradas…Panadería.

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations
git commit -m "feat(db): seed the 6 fixed categories"
```

---

## Task 6: Generar tipos TypeScript

**Files:**
- Create: `lib/database.types.ts`

- [ ] **Step 1: Generar tipos desde el schema local**

```bash
supabase gen types typescript --local > lib/database.types.ts
```
Expected: archivo con `export type Database = { ... }` incluyendo `recipe`, `category`, `post`, `rating`, `subscriber`, y las funciones `rate_recipe`/`subscribe`.

- [ ] **Step 2: Verificar typecheck**

```bash
npx tsc --noEmit
```
Expected: sin errores.

- [ ] **Step 3: Commit**

```bash
git add lib/database.types.ts
git commit -m "feat(db): generate TypeScript types from schema"
```

---

## Task 7: Tests de integración RLS + RPCs (suite DB aparte)

Verifica el comportamiento de seguridad: anon lee solo publicado, no escribe; RPCs funcionan y dedupean; emails privados.

**Files:**
- Create: `vitest.db.config.ts`
- Modify: `vitest.config.ts` (excluir `test/db/**`)
- Create: `test/db/helpers.ts`
- Create: `test/db/rls.test.ts`
- Modify: `package.json` (script `test:db`)

- [ ] **Step 1: Config de la suite DB**

`vitest.db.config.ts`:
```ts
import { defineConfig } from "vitest/config";
import { resolve } from "node:path";

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    include: ["test/db/**/*.{test,spec}.ts"],
    testTimeout: 30000,
  },
  resolve: {
    alias: { "@": resolve(__dirname, ".") },
  },
});
```

- [ ] **Step 2: Excluir `test/db` del unit suite**

En `vitest.config.ts`, agregar `exclude` al objeto `test` (preservando lo existente):
```ts
    include: ["test/**/*.{test,spec}.{ts,tsx}"],
    exclude: ["test/db/**", "node_modules/**"],
```

- [ ] **Step 3: Script `test:db`**

En `package.json` `"scripts"` agregar:
```json
"test:db": "vitest run --config vitest.db.config.ts"
```

- [ ] **Step 4: Helper de clientes**

`test/db/helpers.ts`:
```ts
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const anonKey = process.env.SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const dbConfigured = Boolean(url && anonKey && serviceKey);

export function anonClient() {
  return createClient(url!, anonKey!, { auth: { persistSession: false } });
}

export function serviceClient() {
  return createClient(url!, serviceKey!, { auth: { persistSession: false } });
}
```

- [ ] **Step 5: Escribir el test (failing primero)**

`test/db/rls.test.ts`:
```ts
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
    const slugs = (data ?? []).map((r) => r.slug);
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
```

- [ ] **Step 6: Correr el unit suite (debe seguir verde, sin DB)**

```bash
npm test
```
Expected: PASS (13 tests; `test/db` excluido).

- [ ] **Step 7: Correr la suite DB contra el stack local**

```bash
supabase start >/dev/null 2>&1
export SUPABASE_URL="$(supabase status -o json | python3 -c 'import sys,json;print(json.load(sys.stdin)["API_URL"])')"
export SUPABASE_ANON_KEY="$(supabase status -o json | python3 -c 'import sys,json;print(json.load(sys.stdin)["ANON_KEY"])')"
export SUPABASE_SERVICE_ROLE_KEY="$(supabase status -o json | python3 -c 'import sys,json;print(json.load(sys.stdin)["SERVICE_ROLE_KEY"])')"
npm run test:db
```
Expected: 4 tests PASS. (Si los nombres de campo de `supabase status -o json` difieren — p.ej. `api_url` vs `API_URL` — ajustar y reportar los nombres reales.)

- [ ] **Step 8: Commit**

```bash
git add vitest.config.ts vitest.db.config.ts package.json test/db
git commit -m "test(db): add RLS and RPC integration tests against local Supabase"
```

---

## Self-Review

**Spec coverage (sección "Modelo de datos" + RLS de "Arquitectura"):**
- recipe / category / recipe_category / post / rating / subscriber → Tasks 2, 3. ✅
- enum difficulty, updated_at trigger → Task 1. ✅
- RLS (lectura pública de published; escritura autenticada; rating/subscriber por RPC) → Tasks 3 (RPCs) + 4 (RLS). ✅
- Seed 6 categorías → Task 5. ✅
- Tipos TS → Task 6. ✅
- Test integración RLS + RPCs → Task 7. ✅

**Fuera de alcance (fases posteriores):** auth de Juli + CRUD (Fase 4), uso de las RPCs desde server actions con throttle por IP real (Fase 5/6 — acá la RPC dedupea por ip_hash; el cálculo del hash y el rate-limit por ventana se hacen en la server action), buscador/relacionadas (Fase 5).

**Placeholder scan:** sin TODO/TBD; todo el SQL y tests completos.

**Type consistency:** nombres de tablas/columnas usados en `test/db/rls.test.ts` (recipe.slug/title/published, rating.stars/ip_hash, subscriber.email) coinciden con el schema de Tasks 2-3. RPCs `rate_recipe(p_recipe_id,p_stars,p_ip_hash)` y `subscribe(p_email,p_source)` coinciden entre Task 3 y los `.rpc()` del test.

**Nota de fragilidad conocida:** los nombres de campos de `supabase status -o json` pueden variar por versión de CLI; los steps lo advierten y piden ajustar. El throttle por ventana temporal de ratings (anti-spam) se implementa en la server action de Fase 5, no en la DB.
