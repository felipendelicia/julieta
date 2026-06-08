# Blog de cocina de Julieta — Diseño / Spec v1 (Completo)

**Fecha:** 2026-06-08
**Estado:** Diseño aprobado, pendiente de revisión de spec antes del plan de implementación.

## Resumen

Blog de cocina personal para Julieta (la clienta; hermana de Felipe). Contenido: recetas + posts del día a día + muchas fotos. Referencia de tono: paulinacocina.net. Código custom, no WordPress/no-code.

Estilo visual ya decidido: **Rústico Cálido** (Fraunces + Nunito Sans; crema #FBF4E9, terracota #C65D3B, oliva #6B7042, mostaza #E0A458, marrón #3A2E26; esquinas redondeadas). Marca: wordmark "Julieta".

Alcance de este v1: **completo** — núcleo de recetas + engagement (ratings, guardados, compartir, escalador de porciones) + buscador con filtros + relacionadas + captura de newsletter. Sin comentarios. Lo único diferido es el *envío* de newsletter.

## Objetivos y prioridades

1. **SEO alto.** Páginas públicas SSG/ISR (no client-only), Recipe JSON-LD con `aggregateRating`, sitemap.xml, OG/meta por receta y post, slugs limpios, `next/image`.
2. **Admin sin código.** Juli hace CRUD de recetas/posts y sube fotos desde `/admin`. Nunca toca código.
3. **Performance + estética Rústico Cálido** en todas las páginas (skill `frontend-design` obligatorio para UI).

## Stack (fijo)

- **Next.js** (App Router, React, TypeScript) + **Tailwind**, deploy en **Vercel**.
- **Supabase**: Postgres + Auth + Storage.
- Libs: `@supabase/ssr`, `react-hook-form` + `zod` (forms/validación admin), **Tiptap** (editor WYSIWYG para prosa), **Fuse.js** (búsqueda fuzzy client-side).

## Feature set v1

### Públicas
- **Home** (orden fijo): hero (receta de la semana) → tira de categorías → últimas recetas → del día a día → sobre Julieta → newsletter → footer.
- **Recetas**: listado + detalle. Layout de detalle: breadcrumb → título → byline → meta strip (prep/cocción/total/porciones/dificultad) → foto hero → intro → acciones (guardar/imprimir/compartir) → 2 columnas (ingredientes con checkboxes + pasos numerados con fotos) → tip box → relacionadas.
- **Categorías** (6 fijas): Entradas · Pastas · Carnes · Vegetariano · Dulces · Panadería. Página por categoría.
- **Del día a día**: listado + detalle de posts.
- **Sobre mí**, **buscar** (con filtros), **Mis guardados**.
- **Navegación**: Inicio · Recetas · Categorías ▾ · Del día a día · Sobre mí · buscar.

### Engagement
- **Ratings** ★ (1–5) anónimos por receta. Dedup por flag en localStorage + hash de IP. Se agregan a promedio + conteo y alimentan `aggregateRating` del JSON-LD (estrellas en resultados de Google).
- **Guardados / favoritos**: client-side con **localStorage** (no hay cuentas públicas). Página "Mis guardados" hidrata desde el índice de recetas.
- **Compartir**: Web Share API nativo + fallback (copiar link, redes).
- **Escalador de porciones**: recalcula cantidades de ingredientes según nº de porciones elegido (client-side).
- **Imprimir**: vista print-friendly de la receta.

### Buscador
- Índice estático JSON generado en build/ISR (nombre, categorías, dificultad, tiempo total, ingredientes, intro), normalizado sin acentos. Búsqueda fuzzy con Fuse.js + filtros por categoría / dificultad / tiempo. El mismo índice sirve a "Mis guardados" y "Relacionadas".

### Newsletter
- Form captura email → tabla `subscriber` en Postgres. **Envío diferido** (se enchufa Resend después; ver "Diferido").

## Modelo de datos (Postgres / Supabase)

> Tipos abreviados. Todas con `id uuid pk default gen_random_uuid()`, `created_at`, `updated_at`.

### `recipe`
- `slug` text unique
- `title` text
- `byline` text (default "Julieta")
- `intro` jsonb (Tiptap doc)
- `hero_image` text (path en Storage)
- `prep_min` int, `cook_min` int, `total_min` int (default `prep_min + cook_min`; Juli puede sobreescribir en admin)
- `servings` int
- `difficulty` enum (`facil` | `media` | `dificil`)
- `ingredients` jsonb — array de grupos: `{ title?: string, items: { qty?: number, unit?: string, name: string, note?: string }[] }`. `qty` null = "a gusto" (no escala).
- `steps` jsonb — array ordenado: `{ order: int, text: string, image?: string }`
- `tips` jsonb — array de strings
- `meta_description` text
- `published` bool default false, `published_at` timestamptz

### `category` (seed con las 6 fijas)
- `slug` text unique, `name` text, `image` text (para la tira del home), `position` int

### `recipe_category` (M:N)
- `recipe_id` fk, `category_id` fk (pk compuesta)

### `post` (del día a día)
- `slug` unique, `title`, `cover_image`, `excerpt`, `body` jsonb (Tiptap), `published` bool, `published_at`
- Sin categorías de receta; `tags` text[] opcional.

### `rating`
- `recipe_id` fk, `stars` int (1–5), `ip_hash` text
- Unique parcial por (`recipe_id`, `ip_hash`) para dedup básico.

### `subscriber`
- `email` text unique, `source` text

## Arquitectura

### Rendering
- **Públicas: SSG + ISR.** Revalidación **on-demand** vía server action (`revalidatePath`) cuando Juli publica/edita una receta o post. Fallback de revalidación por tiempo.
- **`/admin`: dinámico**, server components + server actions.

### Auth y seguridad
- **Supabase Auth single-user** (Juli; email+password). `middleware.ts` protege `/admin/*`.
- **RLS** en todas las tablas:
  - Lectura pública solo de filas `published = true` (recipe/post).
  - Escritura: solo usuario autenticado (Juli).
  - `rating`: insert anónimo permitido vía RPC/server action controlada (no insert directo), con validación + throttle por `ip_hash`.
- Inserts anónimos (rating/subscriber) pasan por **server actions** con validación `zod`, honeypot y throttle; nunca por el cliente Supabase con anon key directo a la tabla.

### Imágenes
- **Supabase Storage**, bucket público para imágenes publicadas. Upload desde admin guarda el path. `next/image` para responsive/optimización (remote loader apuntando a Storage).

### Admin (`/admin`)
- Login → dashboard.
- CRUD recetas: form con campos repetibles para **ingredientes** (grupos + líneas con qty/unidad/nombre) y **pasos** (texto + upload de foto), **Tiptap** para intro, selección de categorías, toggle publicado.
- CRUD posts: Tiptap para body, cover, tags, publicado.
- Subida de imágenes con preview.
- `react-hook-form` + `zod` en todos los forms.

### SEO
- **Recipe JSON-LD** por receta (name, image, author, datePublished, description, prepTime/cookTime/totalTime ISO-8601, recipeYield, recipeCategory, recipeIngredient[], recipeInstructions[], keywords, **aggregateRating** desde `rating`).
- `sitemap.xml` dinámico (recetas + posts + categorías publicadas), `robots.txt`.
- OG/meta por receta y post (título, descripción, imagen hero).
- Breadcrumbs + BreadcrumbList JSON-LD. Slugs limpios.

## Testing

- **Unit:** helpers de slug, normalización del buscador, escalador de porciones, mapeo a Recipe JSON-LD, agregación de ratings.
- **Integración:** políticas RLS (lectura pública vs escritura), server actions de rating/subscriber (validación, honeypot, throttle).
- **E2E mínimo:** publicar receta en admin → aparece en pública con JSON-LD y estrellas; dejar rating → se refleja en el promedio.

## Diferido (post-v1)

- **Envío** de newsletter (Resend: emails en Supabase + Audiences/Broadcasts; free tier ~3.000/mes, requiere dominio verificado).
- Cuentas públicas / favoritos sincronizados server-side (hoy localStorage).
- Nutrición en JSON-LD, multi-idioma, paginación avanzada.

## Decisiones resueltas (defaults aprobados)

- Buscador: índice estático client-side (Fuse.js), no Postgres full-text. Revisable si el catálogo crece mucho.
- Posts sin categorías de receta (solo tags opcionales).
- Editor: Tiptap WYSIWYG.
- Favoritos: localStorage (sin cuentas públicas).
- Inserts anónimos vía server actions con throttle, no insert directo a tablas.
