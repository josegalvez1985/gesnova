import { useState } from "react";
import { Share } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useInstalarPwa } from "@/lib/pwa";

/** Lógica compartida: devuelve si hay que mostrar la opción, el handler y el diálogo de iOS. */
export function useInstalarApp() {
  const { puedeInstalar, mostrarInstruccionesIos, instalar } = useInstalarPwa();
  const [abierto, setAbierto] = useState(false);

  const onInstalar = async () => {
    if (mostrarInstruccionesIos) { setAbierto(true); return; }
    try {
      const r = await instalar();
      if (r === "accepted") toast.success("Instalando GESNOVA…");
      else if (r === "dismissed") toast.info("Instalación cancelada. Podés instalarla cuando quieras.");
    } catch {
      toast.error("No se pudo instalar. Probá de nuevo desde el menú del navegador.");
    }
  };

  const dialogo = (
    <Dialog open={abierto} onOpenChange={setAbierto}>
      <DialogContent className="flex max-h-[90dvh] flex-col">
        <DialogHeader>
          <DialogTitle>Instalar GESNOVA</DialogTitle>
          <DialogDescription>
            Tocá <Share className="inline size-4 align-text-bottom" aria-hidden="true" /> Compartir y después «Agregar a pantalla de inicio».
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button onClick={() => setAbierto(false)} className="pointer-coarse:min-h-11">Entendido</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  return { visible: puedeInstalar || mostrarInstruccionesIos, onInstalar, dialogo };
}

