import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { PrimerosPasos } from "./PrimerosPasos";

describe("PrimerosPasos", () => {
  it("abre el modal y avanza un paso", () => {
    render(<PrimerosPasos />);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /primeros pasos/i }));
    expect(screen.getByRole("dialog", { name: /primeros pasos/i })).toBeTruthy();
    expect(screen.getByText(/Paso 1 de 5/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByText(/Paso 2 de 5/)).toBeTruthy();
  });
});
