import { useEffect, useState } from "react";
import { api, ApiError, actualizarUsuario, guardarSesion, leerSesion, limpiarSesion, recuperarSesion, suscribirSesion, type LoginBody, type LoginResponse, type Usuario } from "./api";

export async function login(body: LoginBody) {
  const r = await api<LoginResponse>("/auth/login", { method: "POST", body });
  guardarSesion(r, body.recordar);
  return r.usuario;
}

/** Cierra la sesión en el servidor y la limpia localmente siempre, aunque falle la llamada. */
export async function logout() {
  if (!leerSesion()) { limpiarSesion(); return; }
  try { await api<void>("/auth/logout", { method: "POST" }); } catch { /* se limpia igual */ }
  finally { limpiarSesion(); }
}

/** Al cargar la app: valida el token guardado con GET /auth/yo. Un 401 ya limpia la sesión en api(). */
export async function validarSesion() {
  await recuperarSesion();
  if (!leerSesion()) return;
  try {
    const u = await api<Usuario | null>("/auth/yo");
    if (u && typeof u === "object" && u.id !== undefined && u.id !== null) actualizarUsuario(u);
  } catch (e) {
    // Sin red (status 0) se mantiene la sesión guardada.
    if (!(e instanceof ApiError)) limpiarSesion();
  }
}

/** undefined = todavía cargando (SSR / antes de hidratar) */
export function useSession() {
  const [s, setS] = useState<Usuario | null | undefined>(undefined);
  useEffect(() => {
    const sync = () => setS(leerSesion()?.usuario ?? null);
    // Pestaña nueva sin sesión propia: antes de mandar al login, se la pide a las otras pestañas.
    if (leerSesion()) sync();
    else void recuperarSesion().then(sync);
    return suscribirSesion(sync);
  }, []);
  return s;
}

export const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "U";
