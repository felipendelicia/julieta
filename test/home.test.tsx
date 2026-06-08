import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Home from "@/app/page";

describe("Home", () => {
  it("renderiza el heading principal con la marca", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { level: 1, name: /julieta/i })).toBeInTheDocument();
  });
});
