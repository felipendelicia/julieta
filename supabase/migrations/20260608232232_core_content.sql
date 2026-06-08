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
