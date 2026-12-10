import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** Muestra la contraseña provisoria UNA sola vez: al cerrar, no hay forma de volver a verla. */
export function ClaveProvisoriaDialog({ data, onClose }: { data: { nombre: string; username: string; clave: string } | null; onClose: () => void }) {
  const [copiada, setCopiada] = useState(false);

  const copiar = async () => {
    if (!data) return;
    try {
      await navigator.clipboard.writeText(data.clave);
      setCopiada(true);
      toast.success("Contraseña copiada");
    } catch {
      toast.error("No se pudo copiar. Seleccioná el texto y copialo a mano.");
    }
  };
  const cerrar = () => { setCopiada(false); onClose(); };

  return (
    <Dialog open={!!data} onOpenChange={(o) => !o && cerrar()}>
      <DialogContent className="max-h-[90dvh] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Contraseña provisoria</DialogTitle>
          <DialogDescription>
            Entregásela a {data?.nombre} ({data?.username}). Se muestra una sola vez y vence en 24 horas. Al ingresar, va a tener que definir una contraseña nueva.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2">
          <code className="min-w-0 flex-1 select-all break-all rounded-md border bg-muted px-3 py-2.5 font-mono text-base" aria-label="Contraseña provisoria">{data?.clave}</code>
          <Button type="button" variant="outline" onClick={copiar} aria-label="Copiar contraseña" className="shrink-0 pointer-coarse:min-h-11">
            {copiada ? <Check className="size-4" /> : <Copy className="size-4" />} {copiada ? "Copiada" : "Copiar"}
          </Button>
        </div>
        <p role="status" className="text-xs text-muted-foreground">Cuando cierres esta ventana no vas a poder volver a verla. Si la perdés, restablecé la contraseña de nuevo.</p>
        <DialogFooter><Button type="button" onClick={cerrar}>Listo, ya la copié</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
