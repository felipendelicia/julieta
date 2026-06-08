# Blog Julieta — Fase 1: Fundación · Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **UI gate (proyecto):** Cualquier tarea que cree o modifique UI/diseño (Tasks 6 y 7) DEBE ejecutarse invocando el skill `frontend-design`. No improvisar estilos genéricos.

**Goal:** Dejar un esqueleto de Next.js corriendo con el design system "Rústico Cálido" aplicado, clientes Supabase cableados, tooling de tests, y utilidades base testeadas — listo para construir el modelo de datos en la Fase 2.

**Architecture:** Next.js App Router (Server Components por defecto) + Tailwind v4 (config CSS-first vía `@theme` en `globals.css`) + fuentes con `next/font`. Acceso a Supabase mediante `@supabase/ssr` con un cliente de browser y uno de servidor. Variables de entorno validadas con `zod` en un módulo central. Tests con Vitest + React Testing Library.

**Tech Stack:** Next.js 15 (App Router, TypeScript, React 19), Tailwind CSS v4, `@supabase/ssr` + `@supabase/supabase-js`, `zod`, Vitest, `@testing-library/react`, `jsdom`.

---

## File Structure

Archivos que esta fase crea (los que genera `create-next-app` se omiten salvo que se modifiquen):

- `lib/slugify.ts` — slug a partir de texto (compartido por recetas/posts/categorías).
- `lib/env.ts` — lectura tipada y validada de env vars (zod). Única fuente de verdad para envs.
- `lib/supabase/client.ts` — factory de cliente Supabase para el browser.
- `lib/supabase/server.ts` — factory de cliente Supabase para Server Components / actions (cookies async de Next 15).
- `lib/fonts.ts` — fuentes Fraunces + Nunito Sans vía `next/font/google`.
- `app/globals.css` — Tailwind v4 + `@theme` con tokens Rústico Cálido (colores, fuentes, radios).
- `app/layout.tsx` — root layout: fuentes, header, footer.
- `app/page.tsx` — home placeholder (hero con wordmark "Julieta").
- `components/site-header.tsx` — navegación: Inicio · Recetas · Categorías ▾ · Del día a día · Sobre mí · buscar.
- `components/site-footer.tsx` — footer.
- `vitest.config.ts`, `vitest.setup.ts` — config de tests.
- Tests: `test/slugify.test.ts`, `test/env.test.ts`, `test/site-header.test.tsx`, `test/home.test.tsx`.

---

## Task 1: Scaffold del proyecto + tooling de tests

**Files:**
- Create: todo el scaffold de `create-next-app` en la raíz del repo (que ya contiene `CLAUDE.md`, `docs/`, `propuesta-diseno/`).
- Create: `.gitignore` (ajustes), `vitest.config.ts`, `vitest.setup.ts`, `.env.local.example`.
- Modify: `package.json` (scripts de test).

- [ ] **Step 1: Inicializar git y crear app Next.js en la raíz**

El repo aún no es git. `create-next-app` no escribe en un dir no vacío, así que se scaffolda en un dir temporal y se mueve.

```bash
cd /home/felipe/Documents/Repositories/juli-temp
git init
npx create-next-app@latest .tmp-scaffold \
  --typescript --tailwind --eslint --app --src-dir=false \
  --import-alias "@/*" --use-npm --no-turbopack
# mover contenido (incluye dotfiles) a la raíz y limpiar
shopt -s dotglob
mv .tmp-scaffold/* .
rmdir .tmp-scaffold
shopt -u dotglob
```

- [ ] **Step 2: Ajustar `.gitignore`**

Agregar (si no están) al `.gitignore`:

```gitignore
# Brainstorm/superpowers state
.superpowers/

# Env
.env
.env.local
.env*.local
```

- [ ] **Step 3: Instalar dependencias de test y Supabase**

```bash
npm install @supabase/ssr @supabase/supabase-js zod
npm install -D vitest @vitejs/plugin-react @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom
```

- [ ] **Step 4: Crear `vitest.config.ts`**

```ts
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    globals: true,
    include: ["test/**/*.{test,spec}.{ts,tsx}"],
  },
  resolve: {
    alias: { "@": resolve(__dirname, ".") },
  },
});
```

- [ ] **Step 5: Crear `vitest.setup.ts`**

```ts
import "@testing-library/jest-dom/vitest";
```

- [ ] **Step 6: Agregar scripts a `package.json`**

En `"scripts"` agregar:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 7: Smoke test del tooling**

Crear `test/smoke.test.ts`:

```ts
import { describe, it, expect } from "vitest";

describe("tooling", () => {
  it("runs vitest", () => {
    expect(1 + 1).toBe(2);
  });
});
```

Run: `npm test`
Expected: PASS (1 test).

- [ ] **Step 8: Verificar que el build de Next funciona**

Run: `npm run build`
Expected: build exitoso (página default de Next).

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js app with Tailwind v4 and Vitest tooling"
```

---

## Task 2: Utilidad `slugify`

Genera slugs URL-safe sin acentos. La usarán recetas, posts y categorías.

**Files:**
- Create: `lib/slugify.ts`
- Test: `test/slugify.test.ts`

- [ ] **Step 1: Escribir el test que falla**

`test/slugify.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { slugify } from "@/lib/slugify";

describe("slugify", () => {
  it("baja a minúsculas y separa con guiones", () => {
    expect(slugify("Tarta de Manzana")).toBe("tarta-de-manzana");
  });
  it("quita acentos y ñ", () => {
    expect(slugify("Ñoquis con Créma")).toBe("noquis-con-crema");
  });
  it("colapsa espacios y símbolos", () => {
    expect(slugify("  Pollo   al   horno!! ")).toBe("pollo-al-horno");
  });
  it("recorta guiones sobrantes en los bordes", () => {
    expect(slugify("--Pan & Pizza--")).toBe("pan-pizza");
  });
  it("devuelve string vacío para entrada vacía", () => {
    expect(slugify("   ")).toBe("");
  });
});
```

- [ ] **Step 2: Correr el test para verlo fallar**

Run: `npx vitest run test/slugify.test.ts`
Expected: FAIL ("Cannot find module '@/lib/slugify'" o `slugify is not a function`).

- [ ] **Step 3: Implementación mínima**

`lib/slugify.ts`:

```ts
export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // quita diacríticos (acentos, ñ→n)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-") // no-alfanumérico → guion
    .replace(/^-+|-+$/g, ""); // recorta guiones de los bordes
}
```

- [ ] **Step 4: Correr el test para verlo pasar**

Run: `npx vitest run test/slugify.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add lib/slugify.ts test/slugify.test.ts
git commit -m "feat: add slugify helper"
```

---

## Task 3: Loader de env tipado (`lib/env.ts`)

Valida y expone las env vars públicas de Supabase. Falla rápido si faltan.

**Files:**
- Create: `lib/env.ts`
- Create: `.env.local.example`
- Test: `test/env.test.ts`

- [ ] **Step 1: Escribir el test que falla**

`test/env.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { parseEnv } from "@/lib/env";

describe("parseEnv", () => {
  it("acepta envs válidas", () => {
    const env = parseEnv({
      NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
    });
    expect(env.NEXT_PUBLIC_SUPABASE_URL).toBe("https://abc.supabase.co");
    expect(env.NEXT_PUBLIC_SUPABASE_ANON_KEY).toBe("anon-key");
  });
  it("lanza si falta la URL", () => {
    expect(() =>
      parseEnv({ NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key" }),
    ).toThrow();
  });
  it("lanza si la URL no es válida", () => {
    expect(() =>
      parseEnv({
        NEXT_PUBLIC_SUPABASE_URL: "no-es-url",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
      }),
    ).toThrow();
  });
});
```

- [ ] **Step 2: Correr el test para verlo fallar**

Run: `npx vitest run test/env.test.ts`
Expected: FAIL ("Cannot find module '@/lib/env'").

- [ ] **Step 3: Implementación mínima**

`lib/env.ts`:

```ts
import { z } from "zod";

const schema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
});

export type Env = z.infer<typeof schema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  return schema.parse(source);
}

export const env: Env = parseEnv({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
});
```

- [ ] **Step 4: Correr el test para verlo pasar**

Run: `npx vitest run test/env.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Crear `.env.local.example`**

```bash
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key
```

- [ ] **Step 6: Commit**

```bash
git add lib/env.ts test/env.test.ts .env.local.example
git commit -m "feat: add typed env loader with zod"
```

---

## Task 4: Clientes Supabase (browser + server)

**Files:**
- Create: `lib/supabase/client.ts`
- Create: `lib/supabase/server.ts`

> Nota: estos factories son thin wrappers sobre `@supabase/ssr`; no se testean unitariamente en esta fase (se ejercitan vía integración en la Fase 2, cuando exista schema). Verificación: typecheck + build.

- [ ] **Step 1: Cliente de browser**

`lib/supabase/client.ts`:

```ts
import { createBrowserClient } from "@supabase/ssr";
import { env } from "@/lib/env";

export function createClient() {
  return createBrowserClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}
```

- [ ] **Step 2: Cliente de server (cookies async de Next 15)**

`lib/supabase/server.ts`:

```ts
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { env } from "@/lib/env";

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Llamado desde un Server Component: ignorar (el middleware refresca la sesión).
          }
        },
      },
    },
  );
}
```

- [ ] **Step 3: Verificar typecheck/build**

Run: `npx tsc --noEmit`
Expected: sin errores de tipos.

- [ ] **Step 4: Commit**

```bash
git add lib/supabase/client.ts lib/supabase/server.ts
git commit -m "feat: add Supabase browser and server client factories"
```

---

## Task 5: Fuentes + design tokens Rústico Cálido

**Files:**
- Create: `lib/fonts.ts`
- Modify: `app/globals.css` (reemplazar contenido por Tailwind v4 + `@theme`)

> **UI gate:** invocar `frontend-design` al ejecutar este task.

- [ ] **Step 1: Fuentes con `next/font`**

`lib/fonts.ts`:

```ts
import { Fraunces, Nunito_Sans } from "next/font/google";

export const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

export const nunitoSans = Nunito_Sans({
  subsets: ["latin"],
  variable: "--font-nunito-sans",
  display: "swap",
});
```

- [ ] **Step 2: Tokens Rústico en `app/globals.css`**

Reemplazar el contenido de `app/globals.css` por:

```css
@import "tailwindcss";

@theme {
  /* Paleta Rústico Cálido */
  --color-crema: #fbf4e9;
  --color-terracota: #c65d3b;
  --color-oliva: #6b7042;
  --color-mostaza: #e0a458;
  --color-marron: #3a2e26;

  /* Tipografías (variables seteadas por next/font en el <body>) */
  --font-display: var(--font-fraunces), Georgia, serif;
  --font-sans: var(--font-nunito-sans), system-ui, sans-serif;

  /* Esquinas redondeadas (rústico) */
  --radius-rustico: 1rem;
}

body {
  background-color: var(--color-crema);
  color: var(--color-marron);
  font-family: var(--font-sans);
}

h1, h2, h3, h4 {
  font-family: var(--font-display);
}
```

- [ ] **Step 3: Verificar build**

Run: `npm run build`
Expected: build exitoso (las clases `bg-terracota`, `font-display`, `rounded-rustico`, etc. quedan disponibles vía los tokens de `@theme`).

- [ ] **Step 4: Commit**

```bash
git add lib/fonts.ts app/globals.css
git commit -m "feat: add Rústico Cálido design tokens and fonts"
```

---

## Task 6: Root layout + header + footer

**Files:**
- Create: `components/site-header.tsx`
- Create: `components/site-footer.tsx`
- Modify: `app/layout.tsx`
- Test: `test/site-header.test.tsx`

> **UI gate:** invocar `frontend-design` al ejecutar este task. El test asegura estructura/contenido; el skill define el estilo Rústico.

- [ ] **Step 1: Escribir el test que falla**

`test/site-header.test.tsx`:

```tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { SiteHeader } from "@/components/site-header";

describe("SiteHeader", () => {
  it("muestra el wordmark Julieta", () => {
    render(<SiteHeader />);
    expect(screen.getByText("Julieta")).toBeInTheDocument();
  });

  it("muestra los items de navegación", () => {
    render(<SiteHeader />);
    for (const label of [
      "Inicio",
      "Recetas",
      "Categorías",
      "Del día a día",
      "Sobre mí",
    ]) {
      expect(screen.getByRole("link", { name: label })).toBeInTheDocument();
    }
  });

  it("tiene un control de búsqueda", () => {
    render(<SiteHeader />);
    expect(screen.getByRole("link", { name: /buscar/i })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Correr el test para verlo fallar**

Run: `npx vitest run test/site-header.test.tsx`
Expected: FAIL ("Cannot find module '@/components/site-header'").

- [ ] **Step 3: Implementar `SiteHeader`**

`components/site-header.tsx`:

```tsx
import Link from "next/link";

const NAV = [
  { href: "/", label: "Inicio" },
  { href: "/recetas", label: "Recetas" },
  { href: "/categorias", label: "Categorías" },
  { href: "/del-dia-a-dia", label: "Del día a día" },
  { href: "/sobre-mi", label: "Sobre mí" },
];

export function SiteHeader() {
  return (
    <header className="border-b border-marron/10">
      <nav className="mx-auto flex max-w-5xl items-center justify-between gap-6 px-4 py-4">
        <Link href="/" className="font-display text-2xl text-terracota">
          Julieta
        </Link>
        <ul className="flex items-center gap-5 text-sm">
          {NAV.map((item) => (
            <li key={item.href}>
              <Link href={item.href}>{item.label}</Link>
            </li>
          ))}
          <li>
            <Link href="/buscar" aria-label="Buscar">
              buscar
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
```

- [ ] **Step 4: Implementar `SiteFooter`**

`components/site-footer.tsx`:

```tsx
export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-marron/10">
      <div className="mx-auto max-w-5xl px-4 py-8 text-sm text-marron/70">
        © {new Date().getFullYear()} Julieta · Blog de cocina
      </div>
    </footer>
  );
}
```

- [ ] **Step 5: Conectar layout root**

Reemplazar `app/layout.tsx`:

```tsx
import type { Metadata } from "next";
import { fraunces, nunitoSans } from "@/lib/fonts";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";

export const metadata: Metadata = {
  title: "Julieta · Blog de cocina",
  description: "Recetas y cocina del día a día por Julieta.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={`${fraunces.variable} ${nunitoSans.variable}`}>
      <body className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
```

- [ ] **Step 6: Correr el test para verlo pasar**

Run: `npx vitest run test/site-header.test.tsx`
Expected: PASS (3 tests).

- [ ] **Step 7: Commit**

```bash
git add components/site-header.tsx components/site-footer.tsx app/layout.tsx test/site-header.test.tsx
git commit -m "feat: add site header, footer and root layout"
```

---

## Task 7: Home placeholder

**Files:**
- Modify: `app/page.tsx`
- Test: `test/home.test.tsx`

> **UI gate:** invocar `frontend-design` al ejecutar este task.

- [ ] **Step 1: Escribir el test que falla**

`test/home.test.tsx`:

```tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Home from "@/app/page";

describe("Home", () => {
  it("renderiza el heading principal con la marca", () => {
    render(<Home />);
    expect(
      screen.getByRole("heading", { level: 1, name: /julieta/i }),
    ).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Correr el test para verlo fallar**

Run: `npx vitest run test/home.test.tsx`
Expected: FAIL (la home default de Next no tiene ese heading).

- [ ] **Step 3: Implementar la home placeholder**

Reemplazar `app/page.tsx`:

```tsx
export default function Home() {
  return (
    <section className="rounded-rustico bg-mostaza/15 px-6 py-16 text-center">
      <h1 className="text-4xl text-marron sm:text-5xl">
        La cocina de Julieta
      </h1>
      <p className="mx-auto mt-4 max-w-xl text-marron/70">
        Recetas caseras y cocina del día a día. Pronto, mucho más.
      </p>
    </section>
  );
}
```

- [ ] **Step 4: Correr el test para verlo pasar**

Run: `npx vitest run test/home.test.tsx`
Expected: PASS (1 test).

- [ ] **Step 5: Correr toda la suite + build**

Run: `npm test && npm run build`
Expected: todos los tests PASS y build exitoso.

- [ ] **Step 6: Commit**

```bash
git add app/page.tsx test/home.test.tsx
git commit -m "feat: add placeholder home with brand hero"
```

---

## Self-Review

**Spec coverage (Fase 1 = sección "Stack" + base de "Arquitectura" + "frontend-design" gate):**
- Next.js App Router + TS + Tailwind → Task 1, 5. ✅
- Supabase wiring (`@supabase/ssr` browser + server) → Task 4. ✅
- Design system Rústico (paleta, Fraunces+Nunito, radios) → Task 5. ✅
- Navegación del spec (Inicio · Recetas · Categorías ▾ · Del día a día · Sobre mí · buscar) → Task 6. ✅
- Tooling de tests (base para "Testing" del spec) → Task 1. ✅
- Slugify (necesario para slugs limpios / URLs SEO) → Task 2. ✅
- env tipado → Task 3. ✅

**Fuera de alcance de esta fase (van en planes posteriores):** schema/RLS/seed (Fase 2), páginas públicas + JSON-LD + sitemap (Fase 3), admin/auth/CRUD/upload (Fase 4), engagement+buscador (Fase 5), newsletter capture (Fase 6). El menú "Categorías ▾" se cablea con datos reales en Fase 3; acá es un link.

**Placeholder scan:** sin TBD/TODO; todos los steps de código traen código completo.

**Type consistency:** `slugify` (Task 2), `parseEnv`/`env` (Task 3), `createClient` browser/server (Task 4), `SiteHeader`/`SiteFooter` (Task 6) — nombres usados consistentes en layout y tests.
