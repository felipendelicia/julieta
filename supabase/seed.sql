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
