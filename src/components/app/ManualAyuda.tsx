import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TEMAS_AYUDA } from "@/lib/ayuda";

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function ManualAyuda() {
  const [q, setQ] = useState("");
  const n = norm(q.trim());
  const temas = n ? TEMAS_AYUDA.filter((t) => norm(t.titulo + " " + t.puntos.join(" ")).includes(n)) : TEMAS_AYUDA;

  return (
    <div className="space-y-3 p-5 text-sm">
      <div className="space-y-1.5 sm:max-w-xs">
        <Label htmlFor="ayuda-buscar">Buscar en el manual</Label>
        <Input id="ayuda-buscar" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ej.: contraseña, instalar" className="pointer-coarse:min-h-11" />
      </div>
      <p className="text-xs text-muted-foreground" aria-live="polite">{temas.length} {temas.length === 1 ? "tema" : "temas"}</p>
      {temas.length === 0 ? (
        <p className="rounded-md border bg-muted/50 px-3 py-4 text-center text-muted-foreground">No encontramos temas con esa búsqueda. Probá con otras palabras.</p>
      ) : (
        <div className="divide-y rounded-md border">
          {temas.map((t) => (
            <details key={t.id} className="group" open={n ? true : undefined}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden">
                {t.titulo}
                <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <ul className="list-disc space-y-1 px-3 pb-3 pl-8 text-muted-foreground">
                {t.puntos.map((p) => <li key={p}>{p}</li>)}
              </ul>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}
