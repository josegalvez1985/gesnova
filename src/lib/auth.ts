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
    const s = JSON.parse(raw) as unknown;
    if (!valida(s)) { store.removeItem(KEY); return null; }
    return s;
  } catch { return null; }
}
/** Descarta la sesión falsa de la demo ({name, email}), las mal formadas y las vencidas. */
function valida(s: unknown): s is Session {
  const x = s as Partial<Session> | null;
  if (!x || typeof x !== "object" || typeof x.token !== "string" || !x.usuario || typeof x.usuario.id !== "number") return false;
  return !(x.vence_en && new Date(x.vence_en).getTime() < Date.now());
}

export function getSession(): Session | null {
  if (typeof window === "undefined") return null;
  return leer(sessionStorage) ?? leer(localStorage);
}
export const getToken = () => getSession()?.token ?? null;

const avisar = () => window.dispatchEvent(new Event(EVT));

// Entre pestañas: sessionStorage no se comparte, así que la sesión "sin recordar" viaja por BroadcastChannel.
type Msg = { t: "pedir" } | { t: "sesion"; s: Session | null; recordar: boolean };
let canal: BroadcastChannel | null | undefined;
function getCanal() {
  if (canal !== undefined) return canal;
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return null;
  canal = new BroadcastChannel("gesnova:session");
  canal.onmessage = (e: MessageEvent<Msg>) => {
    const m = e.data as Partial<Msg> | null;
    if (!m || typeof m !== "object") return;
    if (m.t === "pedir") {
      const s = getSession(); // getSession descarta las vencidas
      if (s) difundir(s);
    } else if (m.t === "sesion" && m.s === null) {
      sessionStorage.removeItem(KEY); localStorage.removeItem(KEY);
      avisar();
    } else if (m.t === "sesion" && valida(m.s)) {
      const raw = JSON.stringify(m.s);
      const [store, otro] = m.recordar ? [localStorage, sessionStorage] : [sessionStorage, localStorage];
      if (store.getItem(KEY) === raw && !otro.getItem(KEY)) return;
      sessionStorage.removeItem(KEY); localStorage.removeItem(KEY);
      store.setItem(KEY, raw);
      avisar(); // no se vuelve a difundir
    }
  };
  return canal;
}
function difundir(s: Session | null) {
  getCanal()?.postMessage({ t: "sesion", s, recordar: !!localStorage.getItem(KEY) } satisfies Msg);
}

export function saveSession(s: Session, recordar: boolean) {
  sessionStorage.removeItem(KEY); localStorage.removeItem(KEY);
  (recordar ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(s));
  avisar();
  difundir(s);
}
export function clearSession() {
  sessionStorage.removeItem(KEY); localStorage.removeItem(KEY);
  avisar();
  difundir(null);
}
/** Actualiza los datos del usuario en la sesión guardada (por ejemplo cambiar_clave). */
export function patchUsuario(patch: Partial<Usuario>) {
  const s = getSession();
  if (!s) return;
  const next = { ...s.usuario, ...patch };
  if (JSON.stringify(next) === JSON.stringify(s.usuario)) return;
  const store = localStorage.getItem(KEY) ? localStorage : sessionStorage;
  const nueva = { ...s, usuario: next };
  store.setItem(KEY, JSON.stringify(nueva));
  avisar();
  difundir(nueva);
}

/** undefined = todavía hidratando (SSR / antes del primer efecto, o esperando la sesión de otra pestaña ~300 ms) */
export function useSession() {
  const [s, setS] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    const sync = () => setS(getSession());
    const c = getCanal();
    let espera: ReturnType<typeof setTimeout> | undefined;
    if (!c || getSession()) sync();
    else { c.postMessage({ t: "pedir" } satisfies Msg); espera = setTimeout(sync, 300); }
    window.addEventListener(EVT, sync); window.addEventListener("storage", sync);
    return () => { clearTimeout(espera); window.removeEventListener(EVT, sync); window.removeEventListener("storage", sync); };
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
