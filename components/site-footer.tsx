export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer
      style={{
        position: "relative",
        backgroundColor: "#3A2E26",
        color: "#FBF4E9",
        /* Torn-paper top edge via clip-path */
        clipPath:
          "polygon(0% 8px, 2% 0%, 4% 6px, 6% 0%, 8% 7px, 10% 1px, 12% 5px, 14% 0%, 16% 6px, 18% 1px, 20% 5px, 22% 0%, 24% 7px, 26% 1px, 28% 5px, 30% 0%, 32% 6px, 34% 1px, 36% 5px, 38% 0%, 40% 7px, 42% 1px, 44% 5px, 46% 0%, 48% 6px, 50% 2px, 52% 6px, 54% 0%, 56% 7px, 58% 1px, 60% 5px, 62% 0%, 64% 6px, 66% 1px, 68% 5px, 70% 0%, 72% 7px, 74% 1px, 76% 5px, 78% 0%, 80% 6px, 82% 1px, 84% 5px, 86% 0%, 88% 7px, 90% 1px, 92% 5px, 94% 0%, 96% 6px, 98% 1px, 100% 5px, 100% 100%, 0% 100%)",
        paddingTop: "2.5rem",
        paddingBottom: "2rem",
        marginTop: "4rem",
      }}
    >
      <div
        style={{
          maxWidth: "72rem",
          margin: "0 auto",
          padding: "0 1.5rem",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "0.75rem",
          textAlign: "center",
        }}
      >
        {/* Wordmark */}
        <span
          style={{
            fontFamily: "var(--font-fraunces), Georgia, serif",
            fontSize: "1.5rem",
            fontWeight: 700,
            color: "#E0A458",
            letterSpacing: "-0.01em",
          }}
        >
          Julieta
        </span>

        {/* Olive sprig divider */}
        <span style={{ color: "#6B7042", fontSize: "0.9rem" }} aria-hidden="true">
          ✦
        </span>

        <p
          style={{
            fontFamily: "var(--font-nunito-sans), system-ui, sans-serif",
            fontSize: "0.875rem",
            color: "rgba(251,244,233,0.65)",
            margin: 0,
            letterSpacing: "0.02em",
          }}
        >
          © {year} Julieta · Blog de cocina
        </p>

        <p
          style={{
            fontFamily: "var(--font-nunito-sans), system-ui, sans-serif",
            fontSize: "0.8125rem",
            color: "rgba(251,244,233,0.4)",
            margin: 0,
            fontStyle: "italic",
          }}
        >
          Hecho con amor y harina
        </p>
      </div>
    </footer>
  );
}
