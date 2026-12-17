import { useState } from "react";
import { Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const PASOS: { titulo: string; texto: string[] }[] = [
  {
    titulo: "Registrá tu empresa",
    texto: [
      "La primera vez, tocá Registrala en la pantalla de ingreso y completá los datos de tu empresa y los tuyos.",
      "Al crear la cuenta quedás como Administrador de la empresa.",
    ],
  },
  {
    titulo: "Iniciá sesión",
    texto: [
      "Ingresá con tu usuario o tu correo y tu contraseña. Marcá Mantener la sesión solo en un equipo propio.",
      "Si olvidaste la contraseña, un Administrador de tu empresa te la restablece desde Usuarios: el sistema no envía correos.",
    ],
  },
  {
    titulo: "Sumá a tu equipo",
    texto: [
      "Los demás usuarios los da de alta un Administrador desde Usuarios, con una contraseña provisoria que te comunica a mano.",
      "Cada persona debería cambiarla en su primer ingreso desde Mi perfil.",
    ],
  },
  {
    titulo: "Instalá la app",
    texto: [
      "Si tu navegador lo ofrece, tocá Instalar app en el ingreso o en el menú de tu usuario.",
      "En iPhone y iPad (Safari), usá Compartir y después Agregar a pantalla de inicio.",
    ],
  },
  {
    titulo: "Recorré el menú",
    texto: [
      "El menú lateral (en el celular, el botón de arriba a la izquierda) tiene Principal, Gestión, Organización y Administración.",
      "Cuando necesites ayuda, en Configuración está el Manual de ayuda.",
    ],
  },
];

export function PrimerosPasos() {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const paso = PASOS[i];
  const ultimo = i === PASOS.length - 1;

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (v) setI(0); }}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="w-full pointer-coarse:min-h-11">
          <Rocket className="size-4" aria-hidden="true" />Primeros pasos
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[90dvh] flex-col">
        <DialogHeader>
          <DialogTitle>Primeros pasos</DialogTitle>
          <DialogDescription>Una guía corta para empezar a usar GESNOVA.</DialogDescription>
        </DialogHeader>
        {paso && (
          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto text-sm">
            <p className="text-xs font-medium text-muted-foreground" aria-live="polite">Paso {i + 1} de {PASOS.length}</p>
            <h3 className="text-base font-semibold">{paso.titulo}</h3>
            {paso.texto.map((t) => <p key={t} className="text-muted-foreground">{t}</p>)}
          </div>
        )}
        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" disabled={i === 0} onClick={() => setI((n) => n - 1)} className="pointer-coarse:min-h-11">Anterior</Button>
          {ultimo
            ? <Button type="button" onClick={() => setOpen(false)} className="pointer-coarse:min-h-11">Entendido</Button>
            : <Button type="button" onClick={() => setI((n) => n + 1)} className="pointer-coarse:min-h-11">Siguiente</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
