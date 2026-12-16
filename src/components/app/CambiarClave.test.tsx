import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { guardarSesion, leerSesion, type Sesion } from "@/lib/api";
import { CambiarClave } from "./CambiarClave";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

const sesion: Sesion = {
  token: "t",
  vence_en: new Date(Date.now() + 3600_000).toISOString(),
  usuario: { id: 1, nombre: "Ana", username: "ana", email: "a@a.com", rol: "Solo lectura", empresa_id: 1, empresa: "X", cambiar_clave: false },
};
const json = (status: number, body?: unknown) => new Response(body === undefined ? null : JSON.stringify(body), { status });
let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  localStorage.clear(); sessionStorage.clear(); guardarSesion(sesion, true);
  vi.clearAllMocks();
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const llenar = (actual: string, nueva: string, confirmar = nueva) => {
  fireEvent.change(screen.getByLabelText("Contraseña actual"), { target: { value: actual } });
  fireEvent.change(screen.getByLabelText("Contraseña nueva"), { target: { value: nueva } });
  fireEvent.change(screen.getByLabelText("Repetí la contraseña nueva"), { target: { value: confirmar } });
  fireEvent.click(screen.getByRole("button", { name: "Cambiar contraseña" }));
};

describe("CambiarClave", () => {
  it("204: avisa, limpia el formulario y mantiene la sesión (sin recortar espacios)", async () => {
    fetchMock.mockResolvedValue(json(204));
    render(<CambiarClave />);
    llenar("Vieja1234 ", "Gesnova2026");
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Contraseña actualizada"));
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/auth\/clave$/);
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(String(init.body))).toEqual({ clave_actual: "Vieja1234 ", clave_nueva: "Gesnova2026" });
    expect(screen.getByLabelText("Contraseña actual")).toHaveValue("");
    expect(screen.getByLabelText("Contraseña nueva")).toHaveValue("");
    expect(leerSesion()).not.toBeNull();
  });

  it("400: muestra el error en el campo, no limpia el formulario ni cierra la sesión", async () => {
    fetchMock.mockResolvedValue(json(400, { error: "La clave actual no es correcta" }));
    render(<CambiarClave />);
    llenar("Equivocada1", "Gesnova2026");
    expect(await screen.findByText("La clave actual no es correcta")).toBeInTheDocument();
    expect(screen.getByLabelText("Contraseña actual")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Contraseña nueva")).toHaveValue("Gesnova2026");
    expect(toast.success).not.toHaveBeenCalled();
    expect(leerSesion()).not.toBeNull();
  });

  it("400 de bloqueo: se muestra como error del formulario", async () => {
    fetchMock.mockResolvedValue(json(400, { error: "Ingreso bloqueado por 5 intentos fallidos. Probá de nuevo en 15 minutos." }));
    render(<CambiarClave />);
    llenar("Equivocada1", "Gesnova2026");
    expect(await screen.findByRole("alert")).toHaveTextContent("Ingreso bloqueado por 5 intentos fallidos");
    expect(leerSesion()).not.toBeNull();
  });

  it("valida antes de enviar: clave débil y confirmación distinta", async () => {
    render(<CambiarClave />);
    llenar("Vieja1234", "corta", "otra");
    expect(await screen.findByText(/entre 8 y 100 caracteres/)).toBeInTheDocument();
    expect(screen.getByText("Las contraseñas no coinciden")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("un 401 real sí cierra la sesión", async () => {
    fetchMock.mockResolvedValue(json(401, { error: "Tu sesión venció" }));
    render(<CambiarClave />);
    llenar("Vieja1234", "Gesnova2026");
    await waitFor(() => expect(leerSesion()).toBeNull());
  });
});
