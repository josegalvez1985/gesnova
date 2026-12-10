import { useEffect, useState } from "react";

export type Usuario = {
  id: number; nombre: string; username: string; email: string; rol: string;
  empresa_id: number; empresa: string; cambiar_clave: boolean;
};
export type Session = { token: string; vence_en: string; usuario: Usuario };

// La sesión vive solo en el cliente: sessionStorage por defecto, localStorage con "recordar".
const KEY = "gesnova:session";
const EVT = "gesnova:session-change";

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const ROLES_ESCRITURA = ["administrador", "supervisor", "tecnico", "administrativo"];
export const puedeEscribir = (rol?: string) => !!rol && ROLES_ESCRITURA.includes(norm(rol));
export const esAdmin = (rol?: string) => !!rol && norm(rol) === "administrador";

function leer(store: Storage): Session | null {
  try {
    const raw = store.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Partial<Session>;
    // Descarta la sesión falsa de la demo ({name, email}) y las vencidas.
    if (typeof s.token !== "string" || !s.usuario || typeof s.usuario.id !== "number") { store.removeItem(KEY); return null; }
    if (s.vence_en && new Date(s.vence_en).getTime() < Date.now()) { store.removeItem(KEY); return null; }
    return s as Session;
  } catch { return null; }
}

export function getSession(): Session | null {
  if (typeof window === "undefined") return null;
  return leer(sessionStorage) ?? leer(localStorage);
}
export const getToken = () => getSession()?.token ?? null;

const avisar = () => window.dispatchEvent(new Event(EVT));

export function saveSession(s: Session, recordar: boolean) {
  sessionStorage.removeItem(KEY); localStorage.removeItem(KEY);
  (recordar ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(s));
  avisar();
}
export function clearSession() {
  sessionStorage.removeItem(KEY); localStorage.removeItem(KEY);
  avisar();
}
/** Actualiza los datos del usuario en la sesión guardada (por ejemplo cambiar_clave). */
export function patchUsuario(patch: Partial<Usuario>) {
  const s = getSession();
  if (!s) return;
  const next = { ...s.usuario, ...patch };
  if (JSON.stringify(next) === JSON.stringify(s.usuario)) return;
  const store = localStorage.getItem(KEY) ? localStorage : sessionStorage;
  store.setItem(KEY, JSON.stringify({ ...s, usuario: next }));
  avisar();
}

/** undefined = todavía hidratando (SSR / antes del primer efecto) */
export function useSession() {
  const [s, setS] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    const sync = () => setS(getSession());
    sync();
    window.addEventListener(EVT, sync); window.addEventListener("storage", sync);
    return () => { window.removeEventListener(EVT, sync); window.removeEventListener("storage", sync); };
  }, []);
  return s;
}

/** Permisos según el rol de la sesión. El control real está en el backend. */
export function usePermisos() {
  const session = useSession();
  const rol = session?.usuario.rol;
  return { session, usuario: session?.usuario, canWrite: puedeEscribir(rol), isAdmin: esAdmin(rol) };
}

export const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "U";
