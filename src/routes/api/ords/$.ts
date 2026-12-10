import { createFileRoute } from "@tanstack/react-router";

// Proxy del mismo origen hacia ORDS (build normal). En GitHub Pages el front llama a ORDS directo vía VITE_API_BASE.
// Reenvía método, cuerpo, Content-Type y X-Gesnova-Token, y devuelve status y cuerpo tal cual.
const ORDS_POR_DEFECTO = "https://oracleapex.com/ords/gesnova/api";
const TIMEOUT_MS = 30_000;

function urlBase(): string {
  const env = typeof process !== "undefined" ? process.env?.["ORDS_URL"] : undefined;
  return (env?.trim() || ORDS_POR_DEFECTO).replace(/\/+$/, "");
}

function decodificar(s: string): string | null {
  try { return decodeURIComponent(s); } catch { return null; }
}

function json(status: number, error: string): Response {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

async function reenviar({ request, params }: { request: Request; params: { _splat?: string } }): Promise<Response> {
  const ruta = params._splat ?? "";
  const partes = ruta.split("/").map(decodificar);
  // Evita salirse de la base (SSRF / path traversal) y rutas vacías.
  if (!ruta || partes.some((p) => p === null || p === "" || p === "." || p === ".." || /[\\?#]/.test(p))) {
    return json(400, "Ruta inválida");
  }
  const destino = `${urlBase()}/${(partes as string[]).map(encodeURIComponent).join("/")}${new URL(request.url).search}`;

  const headers = new Headers({ Accept: "application/json" });
  const token = request.headers.get("x-gesnova-token");
  if (token) headers.set("X-Gesnova-Token", token);
  const tipo = request.headers.get("content-type");
  if (tipo) headers.set("Content-Type", tipo);

  const conCuerpo = request.method !== "GET" && request.method !== "HEAD";
  const cuerpo = conCuerpo ? await request.text() : "";

  let res: Response;
  try {
    res = await fetch(destino, {
      method: request.method,
      headers,
      ...(conCuerpo && cuerpo ? { body: cuerpo } : {}),
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (e) {
    if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")) {
      return json(504, "El servidor tardó demasiado en responder. Probá de nuevo.");
    }
    return json(502, "No se pudo conectar con el servidor de GESNOVA. Probá de nuevo en unos segundos.");
  }

  const salida = new Headers({ "cache-control": "no-store" });
  salida.set("content-type", res.headers.get("content-type") ?? "application/json; charset=utf-8");
  const sinCuerpo = res.status === 204 || res.status === 205 || res.status === 304;
  return new Response(sinCuerpo ? null : await res.text(), { status: res.status, headers: salida });
}

export const Route = createFileRoute("/api/ords/$")({
  server: {
    handlers: {
      GET: reenviar,
      POST: reenviar,
      PUT: reenviar,
      DELETE: reenviar,
    },
  },
});
