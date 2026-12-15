import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "./api";
import { getSession, saveSession, type Session } from "./auth";

const sesion = (cambiar_clave = false): Session => ({
  token: "tok123",
  vence_en: new Date(Date.now() + 3_600_000).toISOString(),
  usuario: {
    id: 1,
    nombre: "Ana Pérez",
    username: "ana",
    email: "a@b.c",
    rol: "Administrador",
    empresa_id: 1,
    empresa: "Demo",
    cambiar_clave,
  },
});

const respuesta = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

describe("cliente de la API", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("llama a la API configurada con el token y sin empresa_id", async () => {
    saveSession(sesion(), false);
    fetchMock.mockResolvedValue(respuesta(201, { id: 7 }));
    const r = await api("clientes", { method: "POST", body: { nombre: "X", empresa_id: 99 } });
    expect(r).toEqual({ id: 7 });
    const [url, init] = fetchMock.mock.calls[0]!;
    const base = (import.meta.env.VITE_API_BASE || "/api/ords").replace(/\/+$/, "");
    expect(url).toBe(`${base}/clientes`);
    expect(init.headers["X-Gesnova-Token"]).toBe("tok123");
    expect(JSON.parse(init.body)).toEqual({ nombre: "X" });
  });

  it("no manda token en el login y devuelve el error de la API", async () => {
    fetchMock.mockResolvedValue(respuesta(401, { error: "Usuario o contraseña incorrectos" }));
    await expect(
      api("auth/login", { method: "POST", sinSesion: true, body: { usuario: "a", clave: "b" } }),
    ).rejects.toMatchObject({ status: 401, message: "Usuario o contraseña incorrectos" });
    expect(fetchMock.mock.calls[0]![1].headers["X-Gesnova-Token"]).toBeUndefined();
  });

  it("un 204 no trae cuerpo", async () => {
    saveSession(sesion(), false);
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await expect(api("clientes/3", { method: "DELETE" })).resolves.toBeUndefined();
  });

  it("un 401 fuera del login limpia la sesión", async () => {
    saveSession(sesion(), true);
    fetchMock.mockResolvedValue(respuesta(401, { error: "Sesión vencida" }));
    await expect(api("clientes")).rejects.toBeInstanceOf(ApiError);
    expect(getSession()).toBeNull();
  });

  it.each([401, 409])("un %i en auth/registro no limpia la sesión", async (status) => {
    saveSession(sesion(), false);
    fetchMock.mockResolvedValue(
      respuesta(status, { error: "Ya existe una cuenta con ese correo" }),
    );
    await expect(
      api("auth/registro", { method: "POST", sinSesion: true, body: { empresa: "X" } }),
    ).rejects.toMatchObject({ status, message: "Ya existe una cuenta con ese correo" });
    expect(getSession()).not.toBeNull();
    expect(fetchMock.mock.calls[0]![1].headers["X-Gesnova-Token"]).toBeUndefined();
  });

  it("auth/olvide no manda token aunque haya sesión ni limpia la sesión ante un 401", async () => {
    saveSession(sesion(), false);
    fetchMock.mockResolvedValue(respuesta(401, { error: "No autorizado" }));
    await expect(
      api("auth/olvide", { method: "POST", body: { usuario: "ana" } }),
    ).rejects.toMatchObject({ status: 401 });
    expect(getSession()).not.toBeNull();
    expect(fetchMock.mock.calls[0]![1].headers["X-Gesnova-Token"]).toBeUndefined();
  });

  it("auth/registro no manda token aunque no se pida sinSesion", async () => {
    saveSession(sesion(), false);
    fetchMock.mockResolvedValue(respuesta(201, { email: "a@b.c" }));
    await expect(api("auth/registro", { method: "POST", body: { empresa: "X" } })).resolves.toEqual(
      { email: "a@b.c" },
    );
    expect(fetchMock.mock.calls[0]![1].headers["X-Gesnova-Token"]).toBeUndefined();
    expect(getSession()).not.toBeNull();
  });

  it("un 503 de auth/olvide muestra el mensaje de la API sin cerrar la sesión", async () => {
    fetchMock.mockResolvedValue(
      respuesta(503, { error: "No pudimos enviar el correo. Intentá de nuevo." }),
    );
    await expect(
      api("auth/olvide", { method: "POST", sinSesion: true, body: { usuario: "ana" } }),
    ).rejects.toMatchObject({
      status: 503,
      message: "No pudimos enviar el correo. Intentá de nuevo.",
    });
  });

  it("un 400 de auth/clave no cierra la sesión", async () => {
    saveSession(sesion(true), false);
    fetchMock.mockResolvedValue(respuesta(400, { error: "La contraseña actual no es correcta" }));
    await expect(
      api("auth/clave", { method: "POST", body: { actual: "x", nueva: "y" } }),
    ).rejects.toMatchObject({ status: 400 });
    expect(getSession()).not.toBeNull();
  });

  it("un 403 por contraseña provisoria marca cambiar_clave", async () => {
    saveSession(sesion(false), false);
    fetchMock.mockResolvedValue(
      respuesta(403, { error: "Tenés que definir tu contraseña antes de continuar" }),
    );
    await expect(api("clientes")).rejects.toMatchObject({ status: 403 });
    expect(getSession()?.usuario.cambiar_clave).toBe(true);
  });

  it("guarda la sesión en sessionStorage o localStorage según recordar", () => {
    saveSession(sesion(), false);
    expect(sessionStorage.getItem("gesnova:session")).not.toBeNull();
    expect(localStorage.getItem("gesnova:session")).toBeNull();
    saveSession(sesion(), true);
    expect(localStorage.getItem("gesnova:session")).not.toBeNull();
    expect(sessionStorage.getItem("gesnova:session")).toBeNull();
  });

  it("descarta la sesión falsa de la demo", () => {
    localStorage.setItem("gesnova:session", JSON.stringify({ name: "Demo", email: "d@d.d" }));
    expect(getSession()).toBeNull();
  });
});
