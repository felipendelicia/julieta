import type { Metadata } from "next";
import { fraunces, nunitoSans } from "@/lib/fonts";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";

export const metadata: Metadata = {
  title: "Julieta · Blog de cocina",
  description:
    "Recetas caseras, historias del día a día y mucho amor por la cocina. El rincón culinario de Julieta.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${fraunces.variable} ${nunitoSans.variable} h-full`}
    >
      <body
        style={{
          minHeight: "100%",
          display: "flex",
          flexDirection: "column",
          fontFamily: "var(--font-nunito-sans), system-ui, sans-serif",
          WebkitFontSmoothing: "antialiased" as const,
        }}
      >
        <SiteHeader />
        <main style={{ flex: 1 }}>{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
