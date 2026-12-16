import { useCallback, useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface NavigatorStandalone extends Navigator { standalone?: boolean }

const instalada = () =>
  typeof window !== "undefined" &&
  (window.matchMedia("(display-mode: standalone)").matches || (navigator as NavigatorStandalone).standalone === true);

const esIosSafari = () => {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return ios && /safari/i.test(ua) && !/crios|fxios|edgios/i.test(ua);
};

export function registrarServiceWorker() {
  if (!import.meta.env.PROD || typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  const base = import.meta.env.BASE_URL;
  void navigator.serviceWorker.register(`${base}sw.js`, { scope: base }).catch(() => undefined);
}

export function useInstalarPwa() {
  const [evento, setEvento] = useState<BeforeInstallPromptEvent | null>(null);
  const [yaInstalada, setYaInstalada] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    setYaInstalada(instalada());
    setIos(esIosSafari());
    const onPrompt = (e: Event) => { e.preventDefault(); setEvento(e as BeforeInstallPromptEvent); };
    const onInstalada = () => { setEvento(null); setYaInstalada(true); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalada);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalada);
    };
  }, []);

  /** Devuelve "accepted" | "dismissed", o null si no había prompt. */
  const instalar = useCallback(async () => {
    if (!evento) return null;
    await evento.prompt();
    const { outcome } = await evento.userChoice;
    setEvento(null);
    return outcome;
  }, [evento]);

  return {
    puedeInstalar: !yaInstalada && evento !== null,
    mostrarInstruccionesIos: !yaInstalada && evento === null && ios,
    instalar,
  };
}
