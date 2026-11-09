import { useEffect, useState } from "react";

export type Session = { name: string; email: string };
const KEY = "gesnova:session";
const EVT = "gesnova:session-change";

export function getSession(): Session | null {
  try { const v = localStorage.getItem(KEY); return v ? JSON.parse(v) : null; } catch { return null; }
}
export function signIn(s: Session) { localStorage.setItem(KEY, JSON.stringify(s)); window.dispatchEvent(new Event(EVT)); }
export function signOut() { localStorage.removeItem(KEY); window.dispatchEvent(new Event(EVT)); }
export function updateName(name: string) { const s = getSession(); if (s) signIn({ ...s, name }); }

/** undefined = still loading (SSR / before hydration) */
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
export const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "U";
