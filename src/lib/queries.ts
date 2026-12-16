// Capa de datos: React Query sobre api(). Las consultas solo corren en el cliente y con sesión.
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError, type Moneda } from "./api";
import { useSession } from "./auth";
import { formatMoney } from "./format";

export type Valor = string | number | boolean | null | undefined;
/** Registro genérico de la API: la PK siempre es `id` numérico. */
export type Row = { id: number } & Record<string, Valor>;

export const mensajeError = (e: unknown) =>
  e instanceof Error && e.message ? e.message : "Ocurrió un error, intentá de nuevo";

// No reintentar errores 4xx (validación, permisos, 404): no se arreglan solos.
const reintentar = (n: number, e: unknown) => n < 2 && !(e instanceof ApiError && e.status >= 400 && e.status < 500);

const VACIO: never[] = [];

/** GET con caché. La clave incluye el usuario para no mezclar datos entre sesiones. */
export function useApiQuery<T>(ruta: string, opts: { enabled?: boolean; keepPrevious?: boolean } = {}) {
  const s = useSession();
  return useQuery<T, Error>({
    queryKey: ["api", s?.id ?? 0, ruta],
    queryFn: () => api<T>(ruta),
    enabled: !!s && (opts.enabled ?? true),
    staleTime: 30_000,
    retry: reintentar,
    ...(opts.keepPrevious ? { placeholderData: keepPreviousData } : {}),
  });
}

/** Crear / editar / borrar sobre `ruta`. Al terminar invalida toda la caché de la API. */
export function useMutaciones<T = Row>(ruta: string) {
  const qc = useQueryClient();
  const refrescar = () => qc.invalidateQueries({ queryKey: ["api"] });
  const crear = useMutation({
    mutationFn: (body: Record<string, unknown>) => api<T>(ruta, { method: "POST", body }),
    onSuccess: refrescar,
  });
  const editar = useMutation({
    mutationFn: (a: { id: number; body: Record<string, unknown> }) => api<T>(`${ruta}/${a.id}`, { method: "PATCH", body: a.body }),
    onSuccess: refrescar,
  });
  const borrar = useMutation({
    mutationFn: (id: number) => api<void>(`${ruta}/${id}`, { method: "DELETE" }),
    onSuccess: refrescar,
  });
  return { crear, editar, borrar };
}

/** Lista + mutaciones de un recurso (p. ej. "/clientes"). */
export function useRecurso<T extends { id: number } = Row>(ruta: string) {
  const q = useApiQuery<T[]>(ruta);
  const m = useMutaciones<T>(ruta);
  return {
    items: q.data ?? (VACIO as T[]),
    cargando: q.isPending,
    error: q.isError ? q.error : null,
    refetch: () => { void q.refetch(); },
    ...m,
  };
}

export type Empresa = {
  id: number; nombre_comercial: string; razon_social: string | null; ruc: string | null; telefono: string | null;
  email: string | null; direccion: string | null; moneda: Moneda; zona_horaria: string; prefijo_ot: string;
  dias_alerta: number; creado_en: string;
};

export const useEmpresa = () => useApiQuery<Empresa>("/empresa");

/** Formateador de montos con la moneda de la empresa (guaraníes mientras carga). */
export function useMoney() {
  const moneda = useEmpresa().data?.moneda;
  return (n: unknown) => formatMoney(n, moneda);
}
