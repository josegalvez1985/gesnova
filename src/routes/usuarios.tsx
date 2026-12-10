import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { CrudPage } from "@/components/app/CrudPage";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { api, mensajeError, type Row } from "@/lib/api";
import { usePermisos } from "@/lib/auth";
import { fdate } from "@/lib/format";
import { useOpciones, useRefrescar, type UsuarioCorreoResp } from "@/lib/queries";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/usuarios")({
  head: () => seo("Usuarios", "Usuarios y roles en GESNOVA."),
  component: Usuarios,
});

function Usuarios() {
  const { usuario } = usePermisos();
  const roles = useOpciones("roles");
  const refrescar = useRefrescar();
  const [reset, setReset] = useState<Row | null>(null);
  const yo = usuario?.id;

  const restablecer = useMutation({
    mutationFn: (id: number) => api<UsuarioCorreoResp>(`usuarios/${id}/provisoria`, { method: "POST" }),
  });

  const confirmarReset = async () => {
    if (!reset) return;
    try {
      const r = await restablecer.mutateAsync(reset.id);
      toast.success(`Le enviamos una contraseña provisoria a ${r["email"] ?? reset["email"]}.`);
      setReset(null);
      await refrescar();
    } catch (e) {
      // 503 (no se pudo enviar el correo) y 409 (el propio usuario) llegan con el mensaje de la API.
      toast.error(mensajeError(e));
      setReset(null);
    }
  };

  return (
    <>
      <CrudPage
        resource="usuarios" title="Usuarios" entity="usuario" admin
        description="Personas con acceso al sistema y sus permisos. Solo el Administrador puede modificarlos."
        searchKeys={["nombre", "username", "email", "rol"]}
        filterKey="rol" filterOptions={roles.map((r) => r.label)}
        canDeleteRow={(r) => r.id !== yo}
        onCreated={(r) => toast.success(`Usuario creado. Le enviamos la contraseña provisoria a ${r["email"]}.`)}
        rowActions={(r) => r.id === yo ? null : (
          <DropdownMenuItem onClick={() => setReset(r)}><KeyRound className="size-4" /> Restablecer contraseña</DropdownMenuItem>
        )}
        columns={[
          { key: "nombre", label: "Usuario", className: "font-medium" },
          { key: "username", label: "Nombre de usuario", className: "font-mono text-xs" },
          { key: "email", label: "Email", className: "text-muted-foreground" },
          { key: "rol", label: "Rol", badge: true },
          { key: "ultimo_acceso", label: "Último acceso", render: (r) => fdate(r["ultimo_acceso"]) },
          { key: "estado", label: "Estado", badge: true },
        ]}
        fields={[
          { key: "nombre", label: "Nombre completo", required: true },
          { key: "username", label: "Nombre de usuario", required: true, hint: "3 o más caracteres, sin espacios ni @.",
            validate: (v) => (v.length < 3 || /[\s@]/.test(v) ? "Usá 3 o más caracteres, sin espacios ni @." : undefined) },
          { key: "email", label: "Email", type: "email", required: true },
          { key: "rol_id", label: "Rol", type: "select", options: roles, required: true,
            bloqueado: (i) => (i && i.id === yo ? "No podés cambiar tu propio rol." : undefined) },
          { key: "estado", label: "Estado", type: "select", options: ["Activo", "Suspendido"],
            bloqueado: (i) => (i && i.id === yo ? "No podés suspender tu propia cuenta." : undefined) },
        ]}
      />

      <AlertDialog open={!!reset} onOpenChange={(o) => !o && !restablecer.isPending && setReset(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Restablecer la contraseña de {reset?.["nombre"]}?</AlertDialogTitle>
            <AlertDialogDescription>
              Se le enviará por correo (a {reset?.["email"]}) una nueva contraseña provisoria, válida 24 horas. Su contraseña actual deja de valer y se cierran todas sus sesiones.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={restablecer.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction disabled={restablecer.isPending} onClick={(e) => { e.preventDefault(); void confirmarReset(); }}>
              {restablecer.isPending && <Loader2 className="size-4 animate-spin" />} Restablecer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </>
  );
}
