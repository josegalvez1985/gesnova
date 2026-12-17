import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, ApiError, guardarSesion, leerSesion, motivoCierre, recuperarSesion, type Sesion } from "./api";

const sesion: Sesion = {
  token: "t",
  vence_en: new Date(Date.now() + 3600_000).toISOString(),
  usuario: { id: 1, nombre: "Ana", username: "ana", email: "a@a.com", rol: null, empresa_id: 1, empresa: "X", cambiar_clave: false },
};

const responder = (status: number, body?: unknown) =>
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(body === undefined ? null : JSON.stringify(body), { status })));

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); guardarSesion(sesion, true); });
afterEach(() => vi.unstubAllGlobals());

describe("api()", () => {
  it("403 no limpia la sesión y muestra el mensaje", async () => {
    responder(403, { error: "No tenés permiso" });
    await expect(api("/clientes")).rejects.toMatchObject({ status: 403, message: "No tenés permiso" });
    expect(leerSesion()).not.toBeNull();
  });

  it("401 en ruta privada limpia la sesión con el mensaje", async () => {
    responder(401, { error: "Sesión vencida" });
    await expect(api("/clientes")).rejects.toBeInstanceOf(ApiError);
    expect(leerSesion()).toBeNull();
    expect(motivoCierre()).toBe("Sesión vencida");
  });

  it("401 en /auth/logout limpia sin mensaje", async () => {
    responder(401, { error: "Sesión vencida" });
    await expect(api("/auth/logout", { method: "POST" })).rejects.toBeInstanceOf(ApiError);
    expect(leerSesion()).toBeNull();
    expect(motivoCierre()).toBeNull();
  });

  it("401 en /auth/login no toca la sesión", async () => {
    responder(401, { error: "Credenciales inválidas" });
    await expect(api("/auth/login", { method: "POST", body: {} })).rejects.toMatchObject({ message: "Credenciales inválidas" });
    expect(leerSesion()).not.toBeNull();
  });

  it.each([404, 500])("%i muestra el error del cuerpo", async (st) => {
    responder(st, { error: `Falla ${st}` });
    await expect(api("/x")).rejects.toMatchObject({ status: st, message: `Falla ${st}` });
  });

  it("cuerpo vacío usa el mensaje genérico", async () => {
    responder(503);
    await expect(api("/x")).rejects.toMatchObject({ status: 503, message: "Ocurrió un error, intentá de nuevo" });
  });
});

describe("sesión entre pestañas (sin recordar)", () => {
  it("una pestaña nueva recibe la sesión de otra abierta, y el cierre se propaga", async () => {
    localStorage.clear(); sessionStorage.clear();
    const raw = JSON.stringify(sesion);
    // Simula otra pestaña con la sesión en su sessionStorage.
    const otra = new BroadcastChannel("gesnova:sesion");
    otra.onmessage = (e: MessageEvent<{ tipo: string }>) => { if (e.data.tipo === "pedir") otra.postMessage({ tipo: "sesion", raw }); };
    await recuperarSesion();
    expect(leerSesion()?.token).toBe("t");

    otra.postMessage({ tipo: "cerrar", token: "t" });
    await vi.waitFor(() => expect(leerSesion()).toBeNull());
    otra.close();
  });
});
