import { useCallback, useEffect, useState } from "react";

export type Row = { id: string } & Record<string, any>;
const listeners = new Map<string, Set<() => void>>();

function read<T>(key: string, seed: T[]): T[] {
  try {
    const raw = localStorage.getItem("gesnova:" + key);
    return raw ? JSON.parse(raw) : seed;
  } catch { return seed; }
}

/** Colección persistida en localStorage (demo, sin servidor). */
export function useCollection<T extends Row>(key: string, seed: T[]) {
  const [items, setItems] = useState<T[]>(seed);
  useEffect(() => {
    setItems(read(key, seed));
    const fn = () => setItems(read(key, seed));
    if (!listeners.has(key)) listeners.set(key, new Set());
    listeners.get(key)!.add(fn);
    return () => { listeners.get(key)!.delete(fn); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const commit = useCallback((next: T[]) => {
    localStorage.setItem("gesnova:" + key, JSON.stringify(next));
    listeners.get(key)?.forEach((f) => f());
  }, [key]);

  const current = () => read(key, seed);
  return {
    items,
    add: (item: Omit<T, "id">) => { const r = { ...item, id: crypto.randomUUID().slice(0, 8) } as T; commit([r, ...current()]); return r; },
    update: (id: string, patch: Partial<T>) => commit(current().map((i) => (i.id === id ? { ...i, ...patch } : i))),
    remove: (id: string) => commit(current().filter((i) => i.id !== id)),
  };
}

export const money = (n: number) => "$ " + Number(n || 0).toLocaleString("es-AR");
export const fdate = (d: string) => (d ? new Date(d + "T12:00:00").toLocaleDateString("es-AR", { day: "2-digit", month: "short", year: "numeric" }) : "—");
