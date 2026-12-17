// Cliente de la API de Gesnova (NestJS). Ver la guía de integración del backend.
// Sesión: token opaco en el header X-Gesnova-Token; localStorage si "recordar", si no sessionStorage
// (compartida con las otras pestañas abiertas: ver recuperarSesion).

export type Moneda = "PYG" | "USD" | "ARS";
export type ZonaHoraria = "America/Asuncion" | "America/Argentina/Buenos_Aires" | "America/Sao_Paulo";

export interface RegistroBody {
  empresa: string;
  ruc?: string;
  moneda: Moneda;
  zona_horaria: ZonaHoraria;
  nombre: string;
  username: string;
  email: string;
  clave: string;
}
export interface RegistroResponse { email: string }
export interface LoginBody { usuario: string; clave: string; recordar: boolean }

export interface Usuario {
  id: number;
  nombre: string;
  username: string;
  email: string;
  rol: string | null;
  empresa_id: number; // solo lectura: nunca enviarlo al backend
  empresa: string;
  cambiar_clave: boolean;
}
export interface LoginResponse { token: string; vence_en: string; usuario: Usuario }
export interface Sesion { token: string; vence_en: string; usuario: Usuario }

// VITE_API_URL (en .env.development / .env.production) tiene prioridad sobre estos valores.
const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? "https://gesnova-api.onrender.com/api" : "http://localhost:3000/api");
const KEY = "gesnova:sesion";
const EVT = "gesnova:sesion-change";
const RUTAS_PUBLICAS = ["/auth/login", "/auth/registro", "/auth/logout", "/health", "/db/health"];

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

let motivo: string | null = null;
/** Mensaje del último cierre de sesión forzado por el servidor (vencida, suspendida). */
export const motivoCierre = () => motivo;
export const borrarMotivo = () => { motivo = null; };

export function leerSesion(): Sesion | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(KEY) ?? sessionStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Partial<Sesion> | null;
    const u = s?.usuario as Partial<Usuario> | null | undefined;
    if (!s || typeof s.token !== "string" || !u || typeof u !== "object" || u.id === undefined || u.id === null) {
      limpiarSesion();
      return null;
    }
    if (!(new Date(s.vence_en ?? "").getTime() > Date.now())) {
      limpiarSesion();
      return null;
    }
    return s as Sesion;
  } catch {
    return null;
  }
}

export function guardarSesion(s: Sesion, recordar: boolean) {
  try {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(KEY);
    (recordar ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(s));
  } catch {
    throw new ApiError(0, "No se pudo guardar la sesión en este navegador. Revisá que no esté en modo privado o sin espacio.");
  }
  motivo = null;
  window.dispatchEvent(new Event(EVT));
}

/** Reemplaza el usuario guardado sin cambiar el token ni el almacenamiento. */
export function actualizarUsuario(usuario: Usuario) {
  const enLocal = localStorage.getItem(KEY) !== null;
  const s = leerSesion();
  if (s) guardarSesion({ ...s, usuario }, enLocal);
}

export function limpiarSesion(mensaje?: string) {
  const token = leerToken(sessionStorage.getItem(KEY));
  if (token) canal?.postMessage({ tipo: "cerrar", token } satisfies MsgSesion);
  localStorage.removeItem(KEY);
  sessionStorage.removeItem(KEY);
  motivo = mensaje ?? null;
  window.dispatchEvent(new Event(EVT));
}

export function suscribirSesion(fn: () => void) {
  window.addEventListener(EVT, fn);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY || e.key === null) fn(); };
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVT, fn);
    window.removeEventListener("storage", onStorage);
  };
}

// sessionStorage no se comparte entre pestañas: una pestaña nueva pide la sesión a las abiertas
// por BroadcastChannel, y el cierre de sesión se avisa a las demás. La sesión con "recordar"
// (localStorage) ya es compartida y no pasa por acá.
type MsgSesion = { tipo: "pedir" } | { tipo: "sesion"; raw: string } | { tipo: "cerrar"; token: string };
const canal = typeof window !== "undefined" && "BroadcastChannel" in window ? new BroadcastChannel("gesnova:sesion") : null;

function leerToken(raw: string | null) {
  try { return raw ? ((JSON.parse(raw) as Partial<Sesion> | null)?.token ?? null) : null; } catch { return null; }
}

canal?.addEventListener("message", (e: MessageEvent<MsgSesion>) => {
  const m = e.data;
  if (m.tipo === "pedir") {
    const raw = sessionStorage.getItem(KEY);
    if (raw) canal.postMessage({ tipo: "sesion", raw } satisfies MsgSesion);
  } else if (m.tipo === "cerrar" && leerToken(sessionStorage.getItem(KEY)) === m.token) {
    sessionStorage.removeItem(KEY);
    window.dispatchEvent(new Event(EVT));
  }
});

let recuperando: Promise<void> | null = null;
/** Si esta pestaña no tiene sesión, la pide a las otras pestañas abiertas (espera hasta 300 ms). */
export function recuperarSesion(): Promise<void> {
  if (!canal || leerSesion()) return Promise.resolve();
  return (recuperando ??= new Promise<void>((resolve) => {
    const fin = () => { canal.removeEventListener("message", onMsg); clearTimeout(t); resolve(); };
    const onMsg = (e: MessageEvent<MsgSesion>) => {
      if (e.data.tipo !== "sesion") return;
      if (!leerSesion()) {
        try { sessionStorage.setItem(KEY, e.data.raw); } catch { /* sin almacenamiento: se pide login */ }
        window.dispatchEvent(new Event(EVT));
      }
      fin();
    };
    const t = setTimeout(fin, 300);
    canal.addEventListener("message", onMsg);
    canal.postMessage({ tipo: "pedir" } satisfies MsgSesion);
  }));
}

export async function api<T>(ruta: string, opciones: { method?: string; body?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (opciones.body !== undefined) headers["Content-Type"] = "application/json";
  const sesion = leerSesion();
  if (sesion) headers["X-Gesnova-Token"] = sesion.token;

  let res: Response;
  try {
    res = await fetch(`${API_URL}${ruta}`, {
      method: opciones.method ?? "GET",
      headers,
      ...(opciones.body !== undefined && { body: JSON.stringify(opciones.body) }),
    });
  } catch {
    throw new ApiError(0, "No se pudo conectar con el servidor. Revisá tu conexión.");
  }

  if (res.status === 204) return undefined as T;

  let data: unknown = null;
  try { data = await res.json(); } catch { /* cuerpo vacío o no JSON */ }

  if (res.ok) return data as T;

  // Contrato: todos los errores traen { error: string } en español, en cualquier status.
  const cuerpo = (data ?? {}) as { error?: unknown };
  const mensaje = typeof cuerpo.error === "string" && cuerpo.error ? cuerpo.error : "Ocurrió un error, intentá de nuevo";

  // Solo 401 invalida la sesión. 403 (sin permiso) no la cierra: la pantalla muestra el mensaje.
  if (res.status === 401) {
    if (ruta === "/auth/logout") limpiarSesion();
    else if (!RUTAS_PUBLICAS.includes(ruta)) limpiarSesion(mensaje);
  }
  throw new ApiError(res.status, mensaje);
}
