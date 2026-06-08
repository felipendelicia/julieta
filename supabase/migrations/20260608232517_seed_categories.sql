insert into category (slug, name, position) values
  ('entradas', 'Entradas', 1),
  ('pastas', 'Pastas', 2),
  ('carnes', 'Carnes', 3),
  ('vegetariano', 'Vegetariano', 4),
  ('dulces', 'Dulces', 5),
  ('panaderia', 'Panadería', 6)
on conflict (slug) do nothing;
