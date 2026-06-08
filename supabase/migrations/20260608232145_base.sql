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
