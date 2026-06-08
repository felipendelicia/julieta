# Blog de cocina de Julieta

Blog de cocina personal para Julieta (hermana de Felipe; ella es "la clienta").
Contenido: recetas + posts del día a día + muchas fotos. Referencia: paulinacocina.net.

## Trabajo de diseño / frontend

**Siempre usar el skill `frontend-design` para cualquier diseño o UI** (componentes, páginas, mockups, previews). No improvisar estilos genéricos.

Para explorar requisitos antes de construir algo nuevo, usar `brainstorming` primero. Las instrucciones del usuario tienen prioridad sobre los gates de los skills.

## Stack (decidido)

- Next.js (App Router, React) + Supabase (Postgres + Auth + Storage) + Tailwind, deploy en Vercel.
- Código custom (se descartó WordPress / no-code).
- `/admin`: solo Juli loguea (Supabase Auth, single user), protegido con middleware de Next + RLS de Postgres. CRUD de recetas/posts + subida de imágenes a Storage. Sin editar código.
- SEO prioridad alta: páginas públicas SSG/ISR (no client-only), JSON-LD `Recipe`, `sitemap.xml`, OG/meta por receta, `next/image`.

## Decisiones de diseño fijadas

- **Nombre/marca:** "Julieta" (wordmark). Finalistas de estilo: **Rústico Cálido** vs **Elegante Gourmet** (Juli elige entre estos dos).
- **Rústico Cálido:** Fraunces + Nunito Sans; crema #FBF4E9, terracota #C65D3B, oliva #6B7042, mostaza #E0A458, marrón #3A2E26; esquinas redondeadas.
- **Elegante Gourmet:** Cormorant Garamond + Jost; hueso #FAF7F5, ciruela #5A3E4D, blush #D8A7A0, dorado #C9A24B; esquinas rectas, editorial/centrado.
- **Navegación:** Inicio · Recetas · Categorías ▾ · Del día a día · Sobre mí · buscar.
- **Categorías:** Entradas · Pastas · Carnes · Vegetariano · Dulces · Panadería.
- **Orden del home:** hero (receta de la semana) → tira de categorías → últimas recetas → del día a día → sobre Julieta → newsletter → footer.
- **Layout de receta:** breadcrumb → título → byline → meta strip (prep/cocción/total/porciones/dificultad) → foto hero → intro → acciones (guardar/imprimir/compartir) → 2 columnas (ingredientes con checkboxes + pasos numerados con fotos) → tip box → relacionadas. Estructura mapea a Recipe JSON-LD.

## Archivos de diseño

- `propuesta-diseno/propuesta.html` + `.pdf`: discovery inicial (3 direcciones A/B/C).
- `propuesta-diseno/preview-alta-fidelidad.html`: preview HD interactiva, Rústico vs Elegante × Home/Receta. Deep-link por hash: `#dir=elegante&page=recipe`. Fotos vía Unsplash CDN (requiere internet).
- `propuesta-diseno/previews/*.png`: screenshots + comparativas para mandar a Juli.

## Estado

Fase 0 / discovery. Esperando que Juli confirme estilo final (Rústico vs Elegante) sobre la preview HD. Falta: set de features definitivo. Después: spec → plan → scaffold Next.js.
