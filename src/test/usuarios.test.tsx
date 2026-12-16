import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { guardarSesion, type Sesion } from "@/lib/api";
import { Route } from "@/routes/usuarios";

const sesion = (rol: string): Sesion => ({
  token: "t",
  vence_en: new Date(Date.now() + 3600_000).toISOString(),
  usuario: { id: 1, nombre: "Ana Pérez", username: "ana", email: "ana@x.com", rol, empresa_id: 1, empresa: "X", cambiar_clave: false },
});
const json = (status: number, body?: unknown) => new Response(body === undefined ? null : JSON.stringify(body), { status });
const usuario = (id: number, nombre: string, rol: string) => ({ id, nombre, username: nombre.toLowerCase(), email: `${nombre}@x.com`, rol_id: 1, rol, estado: "Activo", ultimo_acceso: null, creado_en: "2026-01-01T00:00:00Z" });

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  localStorage.clear(); sessionStorage.clear();
  fetchMock = vi.fn(async (url: string) => {
    if (url.endsWith("/usuarios")) return json(200, [usuario(1, "Ana", "Administrador"), usuario(2, "Beto", "Técnico")]);
    if (url.endsWith("/auth/yo")) return json(200, sesion("Administrador").usuario);
    return json(404, { error: "No se encontró el registro" });
  });
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

function montar() {
  const Pagina = Route.options.component as () => React.ReactNode;
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><Pagina /></QueryClientProvider>);
}
const abrirMenu = (nombre: string) => fireEvent.keyDown(screen.getAllByRole("button", { name: `Acciones de ${nombre}` })[0]!, { key: "Enter" });

describe("pantalla de usuarios", () => {
  it("el propio usuario no tiene 'Suspender'; otro usuario sí", async () => {
    guardarSesion(sesion("Administrador"), true);
    montar();
    await screen.findAllByText("Beto");
    abrirMenu("Ana");
    expect(await screen.findByRole("menuitem", { name: /Restablecer contraseña/ })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: /Suspender/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: /Eliminar/ })).not.toBeInTheDocument();
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
  });

  it("otro usuario ofrece Suspender", async () => {
    guardarSesion(sesion("Administrador"), true);
    montar();
    await screen.findAllByText("Beto");
    abrirMenu("Beto");
    expect(await screen.findByRole("menuitem", { name: /Suspender/ })).toBeInTheDocument();
  });

  it("un rol distinto de Administrador ve el aviso y no pide la lista", async () => {
    guardarSesion(sesion("Solo lectura"), true);
    montar();
    expect(await screen.findByText("No tenés permiso para ver esta pantalla")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
