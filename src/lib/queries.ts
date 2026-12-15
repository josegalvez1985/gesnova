import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type Row } from "./api";
import { clearSession, saveSession, useSession, type Session, type Usuario } from "./auth";

export type Option = { value: string | number; label: string };

// Catálogos y sesión no se refrescan con cada alta, edición o baja.
const SIN_REFRESCO = ["auth", "roles", "categorias"];

/** Solo consulta con sesión definida (nunca en SSR) y sin contraseña provisoria pendiente. */
function useHabilitado(extra = true) {
  const s = useSession();
  return !!s && !s.usuario.cambiar_clave && extra;
}

export function useLista<T = Row>(
  recurso: string,
  opts: { enabled?: boolean; staleTime?: number } = {},
) {
  const enabled = useHabilitado(opts.enabled ?? true);
  return useQuery({
    queryKey: [recurso],
    queryFn: ({ signal }) => api<T[]>(recurso, { signal }),
    enabled,
    ...(opts.staleTime !== undefined ? { staleTime: opts.staleTime } : {}),
  });
}

export function useDetalle<T = Row>(recurso: string, id: string | number) {
  const enabled = useHabilitado();
  return useQuery({
    queryKey: [recurso, "detalle", String(id)],
    queryFn: ({ signal }) => api<T>(`${recurso}/${id}`, { signal }),
    enabled,
  });
}

/** Consulta suelta (reportes, empresa, bitácora…) con su propia clave. */
export function useConsulta<T>(
  path: string,
  key: unknown[] = [path],
  opts: { mantener?: boolean } = {},
) {
  const enabled = useHabilitado();
  return useQuery({
    queryKey: key,
    queryFn: ({ signal }) => api<T>(path, { signal }),
    enabled,
    ...(opts.mantener ? { placeholderData: keepPreviousData } : {}),
  });
}

/** Opciones {value: id, label} para un select a partir de una lista. */
export function useOpciones(
  recurso: string,
  etiqueta: (r: Row) => string = (r) => String(r["nombre"] ?? r.id),
): Option[] {
  const q = useLista(
    recurso,
    recurso === "roles" || recurso === "categorias" ? { staleTime: Infinity } : {},
  );
  return (q.data ?? []).map((r) => ({ value: r.id, label: etiqueta(r) }));
}

export function useRefrescar() {
  const qc = useQueryClient();
  return () =>
    qc.invalidateQueries({ predicate: (q) => !SIN_REFRESCO.includes(String(q.queryKey[0])) });
}

export function useCrud(recurso: string) {
  const refrescar = useRefrescar();
  const crear = useMutation({
    mutationFn: (body: Record<string, unknown>) => api<Row>(recurso, { method: "POST", body }),
    onSuccess: () => refrescar(),
  });
  const actualizar = useMutation({
    mutationFn: ({ id, body }: { id: number; body: Record<string, unknown> }) =>
      api<Row>(`${recurso}/${id}`, { method: "PUT", body }),
    onSuccess: () => refrescar(),
  });
  const eliminar = useMutation({
    mutationFn: (id: number) => api<void>(`${recurso}/${id}`, { method: "DELETE" }),
    onSuccess: () => refrescar(),
  });
  return { crear, actualizar, eliminar };
}

// ---- Autenticación ----

export type LoginResp = Session;

export function useLogin() {
  return useMutation({
    mutationFn: async (v: { usuario: string; clave: string; recordar: boolean }) => {
      const r = await api<LoginResp>("auth/login", { method: "POST", sinSesion: true, body: v });
      saveSession(r, v.recordar);
      return r;
    },
  });
}

export type RegistroBody = {
  empresa: string;
  ruc?: string;
  moneda: string;
  zona_horaria: string;
  nombre: string;
  username: string;
  email: string;
  clave: string;
};

/** El registro crea la empresa y el administrador; no inicia sesión automáticamente. */
export function useRegistro() {
  return useMutation({
    mutationFn: (v: RegistroBody) =>
      api<{ email: string }>("auth/registro", { method: "POST", sinSesion: true, body: v }),
  });
}

/** Siempre responde 200 con un mensaje genérico (no revela si la cuenta existe). */
export function useOlvide() {
  return useMutation({
    mutationFn: (v: { usuario: string }) =>
      api<{ mensaje: string }>("auth/olvide", { method: "POST", sinSesion: true, body: v }),
  });
}

/** Respuesta de crear usuario y de restablecer: el usuario + confirmación de envío (nunca la clave). */
export type UsuarioCorreoResp = Row & { correo_enviado: boolean };

export function useCambiarClave() {
  return useMutation({
    mutationFn: (v: { actual: string; nueva: string }) =>
      api<unknown>("auth/clave", { method: "POST", body: v }),
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return async () => {
    try {
      await api("auth/logout", { method: "POST" });
    } catch {
      /* la sesión local se limpia igual */
    }
    clearSession();
    qc.clear();
  };
}

export function usePerfil() {
  const s = useSession();
  return useQuery({
    queryKey: ["auth", "yo"],
    queryFn: async ({ signal }) => {
      const r = await api<Usuario | { usuario: Usuario }>("auth/yo", { signal });
      return "usuario" in r ? r.usuario : r;
    },
    enabled: !!s,
    staleTime: Infinity,
    retry: false,
  });
}
