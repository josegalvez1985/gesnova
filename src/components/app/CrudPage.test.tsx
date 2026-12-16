import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { guardarSesion, type Sesion } from "@/lib/api";
import { CrudPage } from "./CrudPage";

const sesion: Sesion = {
  token: "t",
  vence_en: new Date(Date.now() + 3600_000).toISOString(),
  usuario: { id: 1, nombre: "Ana", username: "ana", email: "a@a.com", rol: "Administrador", empresa_id: 1, empresa: "X", cambiar_clave: false },
};

type Llamada = { url: string; method: string; body: unknown };
let llamadas: Llamada[] = [];
let respuestas: Record<string, () => Response>;

const json = (status: number, body?: unknown) => new Response(body === undefined ? null : JSON.stringify(body), { status });

beforeEach(() => {
  localStorage.clear(); sessionStorage.clear(); guardarSesion(sesion, true);
  llamadas = [];
  respuestas = {};
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    llamadas.push({ url, method, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    const path = url.replace(/^.*\/api/, "");
    return (respuestas[`${method} ${path}`] ?? (() => json(404, { error: "No se encontró el registro" })))();
  }));
});
afterEach(() => vi.unstubAllGlobals());

function montar() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <CrudPage ruta="/clientes" title="Clientes" entity="cliente" description="d" searchKeys={["nombre"]}
        columns={[{ key: "nombre", label: "Cliente" }, { key: "email", label: "Email" }]}
        fields={[{ key: "nombre", label: "Nombre", required: true }, { key: "email", label: "Email", type: "email", required: true }]} />
    </QueryClientProvider>,
  );
}

describe("CrudPage con API", () => {
  it("lista los registros que devuelve la API", async () => {
    respuestas["GET /clientes"] = () => json(200, [{ id: 1, nombre: "Hotel Andino", email: "h@a.com" }]);
    montar();
    expect((await screen.findAllByText("Hotel Andino")).length).toBeGreaterThan(0);
    expect(llamadas[0]?.url).toMatch(/\/clientes$/);
  });

  it("muestra el error y permite reintentar", async () => {
    respuestas["GET /clientes"] = () => json(403, { error: "Falló la base" });
    montar();
    expect(await screen.findByText("Falló la base")).toBeInTheDocument();
    respuestas["GET /clientes"] = () => json(200, []);
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect((await screen.findAllByText(/Todavía no hay registros/)).length).toBeGreaterThan(0);
  });

  it("crea un registro con POST y solo los campos del formulario", async () => {
    respuestas["GET /clientes"] = () => json(200, []);
    respuestas["POST /clientes"] = () => json(201, { id: 2, nombre: "Café Aurora", email: "c@a.com" });
    montar();
    fireEvent.click(await screen.findByRole("button", { name: /Nuevo cliente/ }));
    fireEvent.change(screen.getByLabelText(/Nombre/), { target: { value: "Café Aurora" } });
    fireEvent.change(screen.getByLabelText(/Email/), { target: { value: "c@a.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(llamadas.some((l) => l.method === "POST")).toBe(true));
    expect(llamadas.find((l) => l.method === "POST")?.body).toEqual({ nombre: "Café Aurora", email: "c@a.com" });
  });

  it("muestra el mensaje del backend si el alta falla y deja el formulario abierto", async () => {
    respuestas["GET /clientes"] = () => json(200, []);
    respuestas["POST /clientes"] = () => json(400, { error: 'El campo "email" no tiene un formato válido' });
    montar();
    fireEvent.click(await screen.findByRole("button", { name: /Nuevo cliente/ }));
    fireEvent.change(screen.getByLabelText(/Nombre/), { target: { value: "X" } });
    fireEvent.change(screen.getByLabelText(/Email/), { target: { value: "x@y.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect((await screen.findAllByText('El campo "email" no tiene un formato válido')).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Guardar" })).toBeInTheDocument();
  });
});
