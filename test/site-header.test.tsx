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
    for (const label of ["Inicio","Recetas","Categorías","Del día a día","Sobre mí"]) {
      expect(screen.getByRole("link", { name: label })).toBeInTheDocument();
    }
  });
  it("tiene un control de búsqueda", () => {
    render(<SiteHeader />);
    expect(screen.getByRole("link", { name: /buscar/i })).toBeInTheDocument();
  });
});
