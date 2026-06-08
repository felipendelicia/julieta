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
