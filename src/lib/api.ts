import { toast } from "sonner";
import { clearSession, getSession, getToken, patchUsuario } from "./auth";

/** Registro de la API: id numérico y claves en snake_case (ver docs/api.md). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = { id: number } & Record<string, any>;

// Por defecto el navegador pasa por el proxy del mismo origen; el build de GitHub Pages
// define VITE_API_BASE con la URL de ORDS (sin barra final) para llamarlo directo.
const BASE = (import.meta.env.VITE_API_BASE || "/api/ords").replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

type Opts = { method?: "GET" | "POST" | "PUT" | "DELETE"; body?: unknown; signal?: AbortSignal | undefined; sinSesion?: boolean };

/** Nunca se manda empresa_id: la empresa sale de la sesión. */
function limpiar(body: unknown) {
  if (body && typeof body === "object" && !Array.isArray(body) && "empresa_id" in body) {
    const { empresa_id: _omitido, ...resto } = body as Record<string, unknown>;
    return resto;
  }
  return body;
}

/** Endpoints públicos: sin token y un 401 no significa sesión vencida. */
const PUBLICOS = ["auth/login", "auth/registro", "auth/olvide"];

function manejoGlobal(path: string, status: number, mensaje: string) {
  // 401 fuera de los endpoints públicos: la sesión ya no sirve. El Gate redirige a /login al quedar sin sesión.
  if (status === 401 && !PUBLICOS.includes(path) && path !== "auth/logout" && getSession()) {
    clearSession();
    toast.error(mensaje || "Tu sesión venció. Ingresá de nuevo.");
  }
  // 403 por contraseña provisoria: el Gate lleva a la pantalla de cambio obligatorio.
  if (status === 403 && /definir tu contrase/i.test(mensaje)) patchUsuario({ cambiar_clave: true });
}

export async function api<T = unknown>(path: string, opts: Opts = {}): Promise<T> {
  const clean = path.replace(/^\/+/, "");
  const headers: Record<string, string> = { Accept: "application/json" };
  const token = opts.sinSesion || PUBLICOS.includes(clean) ? null : getToken();
  if (token) headers["X-Gesnova-Token"] = token;
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";

  // Sin proxy: el token no debe seguir un redirect a otro origen, y no se espera más de 30 s.
  const timeout = AbortSignal.timeout(30_000);
  let res: Response;
  try {
    res = await fetch(`${BASE}/${clean}`, {
      method: opts.method ?? "GET",
      headers,
      redirect: "error",
      signal: opts.signal ? AbortSignal.any([opts.signal, timeout]) : timeout,
      ...(opts.body !== undefined ? { body: JSON.stringify(limpiar(opts.body)) } : {}),
    });
  } catch (e) {
    if (timeout.aborted && !opts.signal?.aborted) throw new ApiError("El servidor tardó demasiado en responder. Intentá de nuevo.", 0);
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiError("No se pudo conectar con el servidor. Revisá tu conexión e intentá de nuevo.", 0);
  }

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  let data: unknown;
  try { data = text ? JSON.parse(text) : undefined; } catch { data = undefined; }

  if (!res.ok) {
    const e = (data as { error?: unknown } | undefined)?.error;
    const mensaje = typeof e === "string" && e ? e : `El servidor respondió con un error (${res.status}).`;
    manejoGlobal(clean, res.status, typeof e === "string" ? e : "");
    throw new ApiError(mensaje, res.status);
  }
  return data as T;
}

export const mensajeError = (e: unknown) => (e instanceof Error ? e.message : "Ocurrió un error inesperado.");
