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
