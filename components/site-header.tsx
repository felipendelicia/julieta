import Link from "next/link";

const NAV_LINKS = [
  { label: "Inicio", href: "/" },
  { label: "Recetas", href: "/recetas" },
  { label: "Categorías", href: "/categorias" },
  { label: "Del día a día", href: "/del-dia-a-dia" },
  { label: "Sobre mí", href: "/sobre-mi" },
] as const;

export function SiteHeader() {
  return (
    <header
      style={{
        backgroundColor: "#FBF4E9",
        borderBottom: "1px solid #F0E3CC",
        boxShadow: "0 2px 12px 0 rgba(58,46,38,0.06)",
        position: "sticky",
        top: 0,
        zIndex: 50,
        /* Terracota accent stripe at top */
        borderTop: "3px solid #C65D3B",
      }}
    >
      <div
        style={{
          maxWidth: "72rem",
          margin: "0 auto",
          padding: "0 1.5rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "2rem",
          height: "4.5rem",
        }}
      >
        {/* Wordmark */}
        <Link
          href="/"
          aria-label="Julieta — Inicio"
          style={{
            fontFamily: "var(--font-fraunces), Georgia, serif",
            fontSize: "clamp(1.5rem, 3vw, 1.875rem)",
            fontWeight: 700,
            color: "#C65D3B",
            letterSpacing: "-0.01em",
            textDecoration: "none",
            flexShrink: 0,
            lineHeight: 1,
            /* Subtle ink-press feel via text-shadow */
            textShadow: "1px 1px 0 rgba(58,46,38,0.08)",
          }}
        >
          Julieta
        </Link>

        {/* Main nav */}
        <nav aria-label="Navegación principal">
          <ul
            style={{
              listStyle: "none",
              margin: 0,
              padding: 0,
              display: "flex",
              alignItems: "center",
              gap: "0.25rem",
              flexWrap: "nowrap",
            }}
          >
            {NAV_LINKS.map(({ label, href }) => (
              <li key={href}>
                <Link
                  href={href}
                  style={{
                    fontFamily:
                      "var(--font-nunito-sans), system-ui, sans-serif",
                    fontSize: "0.9rem",
                    fontWeight: 600,
                    color: "#3A2E26",
                    textDecoration: "none",
                    padding: "0.375rem 0.625rem",
                    borderRadius: "0.5rem",
                    letterSpacing: "0.02em",
                    display: "inline-block",
                    transition: "color 0.2s ease, background-color 0.2s ease",
                    whiteSpace: "nowrap",
                  }}
                  /* Hover handled via CSS class below for accessibility */
                  className="nav-link"
                >
                  {label}
                  {label === "Categorías" && (
                    <span
                      aria-hidden="true"
                      style={{
                        marginLeft: "0.2em",
                        fontSize: "0.75em",
                        opacity: 0.7,
                      }}
                    >
                      ▾
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Buscar */}
        <Link
          href="/buscar"
          aria-label="Buscar recetas"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.4rem",
            fontFamily: "var(--font-nunito-sans), system-ui, sans-serif",
            fontSize: "0.875rem",
            fontWeight: 600,
            color: "#FBF4E9",
            backgroundColor: "#C65D3B",
            padding: "0.4rem 0.875rem",
            borderRadius: "9999px",
            textDecoration: "none",
            flexShrink: 0,
            transition: "background-color 0.2s ease",
            letterSpacing: "0.02em",
          }}
        >
          <SearchIcon />
          <span>Buscar</span>
        </Link>
      </div>

      <style>{`
        .nav-link:hover {
          color: #C65D3B !important;
          background-color: rgba(198,93,59,0.07) !important;
        }
      `}</style>
    </header>
  );
}

function SearchIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}
