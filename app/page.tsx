export default function Home() {
  return (
    <div
      style={{
        minHeight: "calc(100vh - 4.5rem)",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* ── Hero section ── */}
      <section
        style={{
          position: "relative",
          overflow: "hidden",
          padding: "5rem 1.5rem 6rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          flexGrow: 1,
        }}
      >
        {/* Warm radial glow behind hero */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(ellipse 70% 60% at 50% 40%, rgba(224,164,88,0.18) 0%, rgba(198,93,59,0.06) 50%, transparent 80%)",
            pointerEvents: "none",
          }}
        />

        {/* Decorative leaf/sprig element */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            top: "2rem",
            right: "clamp(2rem, 8vw, 8rem)",
            fontSize: "clamp(3rem, 6vw, 5rem)",
            opacity: 0.12,
            transform: "rotate(20deg)",
            userSelect: "none",
            color: "#6B7042",
          }}
        >
          🌿
        </div>
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            bottom: "3rem",
            left: "clamp(2rem, 6vw, 6rem)",
            fontSize: "clamp(2rem, 4vw, 3.5rem)",
            opacity: 0.1,
            transform: "rotate(-15deg)",
            userSelect: "none",
            color: "#C65D3B",
          }}
        >
          🌿
        </div>

        {/* Hero card */}
        <div
          style={{
            position: "relative",
            maxWidth: "52rem",
            margin: "0 auto",
          }}
        >
          {/* Tagline pill */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
              backgroundColor: "#E0A458",
              color: "#3A2E26",
              fontFamily: "var(--font-nunito-sans), system-ui, sans-serif",
              fontSize: "0.8125rem",
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              padding: "0.35rem 0.875rem",
              borderRadius: "9999px",
              marginBottom: "1.5rem",
            }}
          >
            <span aria-hidden="true">✦</span>
            Blog de cocina personal
            <span aria-hidden="true">✦</span>
          </div>

          {/* Main heading — satisfies test: getByRole("heading", {level:1, name:/julieta/i}) */}
          <h1
            style={{
              fontFamily: "var(--font-fraunces), Georgia, serif",
              fontSize: "clamp(2.75rem, 7vw, 5.25rem)",
              fontWeight: 700,
              color: "#3A2E26",
              lineHeight: 1.1,
              margin: "0 0 1.5rem",
              letterSpacing: "-0.02em",
            }}
          >
            La cocina de{" "}
            <span
              style={{
                color: "#C65D3B",
                display: "inline-block",
                position: "relative",
              }}
            >
              Julieta
              {/* Handwritten underline */}
              <svg
                aria-hidden="true"
                viewBox="0 0 200 12"
                style={{
                  position: "absolute",
                  bottom: "-0.2em",
                  left: 0,
                  width: "100%",
                  height: "0.35em",
                  overflow: "visible",
                }}
                preserveAspectRatio="none"
              >
                <path
                  d="M2 9 C 40 3, 80 12, 120 6 C 150 2, 175 10, 198 7"
                  fill="none"
                  stroke="#E0A458"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>

          {/* Subtitle */}
          <p
            style={{
              fontFamily: "var(--font-nunito-sans), system-ui, sans-serif",
              fontSize: "clamp(1.0625rem, 2vw, 1.25rem)",
              color: "rgba(58,46,38,0.72)",
              lineHeight: 1.7,
              maxWidth: "36rem",
              margin: "0 auto 2.5rem",
            }}
          >
            Recetas de temporada, historias de cocina y todo lo que pasa cuando
            cocinar se convierte en un acto de amor.
          </p>

          {/* CTA buttons */}
          <div
            style={{
              display: "flex",
              gap: "1rem",
              justifyContent: "center",
              flexWrap: "wrap",
            }}
          >
            <a
              href="/recetas"
              style={{
                fontFamily: "var(--font-nunito-sans), system-ui, sans-serif",
                fontWeight: 700,
                fontSize: "0.9375rem",
                color: "#FBF4E9",
                backgroundColor: "#C65D3B",
                padding: "0.75rem 1.75rem",
                borderRadius: "9999px",
                textDecoration: "none",
                letterSpacing: "0.02em",
                display: "inline-block",
                transition: "background-color 0.2s ease",
              }}
            >
              Ver recetas →
            </a>
            <a
              href="/del-dia-a-dia"
              style={{
                fontFamily: "var(--font-nunito-sans), system-ui, sans-serif",
                fontWeight: 600,
                fontSize: "0.9375rem",
                color: "#3A2E26",
                backgroundColor: "transparent",
                border: "2px solid rgba(58,46,38,0.2)",
                padding: "0.75rem 1.75rem",
                borderRadius: "9999px",
                textDecoration: "none",
                letterSpacing: "0.02em",
                display: "inline-block",
              }}
            >
              Del día a día
            </a>
          </div>

          {/* Decorative divider */}
          <div
            aria-hidden="true"
            style={{
              marginTop: "4rem",
              display: "flex",
              alignItems: "center",
              gap: "1rem",
              justifyContent: "center",
              color: "#6B7042",
              opacity: 0.5,
            }}
          >
            <span style={{ height: "1px", width: "4rem", backgroundColor: "#6B7042", display: "block" }} />
            <span style={{ fontSize: "0.875rem", letterSpacing: "0.15em" }}>✦ ✦ ✦</span>
            <span style={{ height: "1px", width: "4rem", backgroundColor: "#6B7042", display: "block" }} />
          </div>
        </div>
      </section>
    </div>
  );
}
