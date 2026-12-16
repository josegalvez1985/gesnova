import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { KeyRound, ShieldCheck, UserCheck, UserX } from "lucide-react";
import { PageHeader, Panel } from "@/components/app/PageHeader";
import { StatusBadge } from "@/components/app/StatusBadge";
import { CrudPage, type Accion, type Field, type Row } from "@/components/app/CrudPage";
import { PasswordInput } from "@/components/app/PasswordInput";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { api, type Usuario } from "@/lib/api";
import { useSession, validarSesion } from "@/lib/auth";
import { validarClaveNueva } from "@/lib/clave";
import { mensajeError, useApiQuery, useMutaciones } from "@/lib/queries";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/usuarios")({
  head: () => seo("Usuarios", "Usuarios y roles en GESNOVA."),
  component: UsuariosPage,
});

const AYUDA_CLAVE = "Comunicale esta contraseña al usuario. Podrá cambiarla desde Configuración.";
const fechaHora = (v: unknown) => {
  if (typeof v !== "string" || !v) return "Nunca";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "Nunca" : d.toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" });
};

function UsuariosPage() {
  const yo = useSession();
  if (yo === undefined) {
    return (
      <div>
        <PageHeader title="Usuarios y permisos" description="Personas con acceso al sistema y sus permisos." />
        <div role="status" aria-label="Cargando usuarios"><Skeleton className="h-48 w-full" /></div>
      </div>
    );
  }
  // El backend responde 403 a quien no es Administrador: ni siquiera se pide la lista.
  if (yo?.rol !== "Administrador") return <SinPermiso yo={yo} />;
  return <UsuariosAdmin yo={yo} />;
}

function SinPermiso({ yo }: { yo: Usuario | null }) {
  return (
    <div>
      <PageHeader title="Usuarios y permisos" description="Personas con acceso al sistema y sus permisos." />
      <Panel>
        <div role="alert" className="flex flex-col items-center gap-2 px-4 py-12 text-center">
          <ShieldCheck className="size-8 text-muted-foreground opacity-60" aria-hidden="true" />
          <p className="font-medium">No tenés permiso para ver esta pantalla</p>
          <p className="max-w-md text-sm text-muted-foreground">Solo un Administrador puede gestionar usuarios. Si lo necesitás, pedíselo a alguien de tu empresa con ese rol.</p>
        </div>
      </Panel>
      {yo && (
        <Panel title="Tu usuario" className="mt-4 max-w-xl">
          <dl className="grid gap-4 p-5 sm:grid-cols-2">
            <div><dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Nombre</dt><dd className="mt-1 text-sm font-medium">{yo.nombre}</dd></div>
            <div><dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Usuario</dt><dd className="mt-1 text-sm font-medium">{yo.username}</dd></div>
            <div><dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Email</dt><dd className="mt-1 break-all text-sm font-medium">{yo.email}</dd></div>
            <div><dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Rol</dt><dd className="mt-1 text-sm font-medium">{yo.rol ? <StatusBadge value={yo.rol} /> : "Sin rol asignado"}</dd></div>
            <div className="sm:col-span-2"><dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Empresa</dt><dd className="mt-1 text-sm font-medium">{yo.empresa}</dd></div>
          </dl>
        </Panel>
      )}
    </div>
  );
}

function UsuariosAdmin({ yo }: { yo: Usuario }) {
  const { editar } = useMutaciones("/usuarios");
  const lista = useApiQuery<Row[]>("/usuarios");
  const [aSuspender, setASuspender] = useState<Row | null>(null);
  const [suspendiendo, setSuspendiendo] = useState(false);
  const [aRestablecer, setARestablecer] = useState<Row | null>(null);

  // Si el administrador edita su propio nombre, usuario o email, se refresca el header (GET /auth/yo).
  const propio = lista.data?.find((r) => r.id === yo.id);
  useEffect(() => {
    if (propio && (propio["nombre"] !== yo.nombre || propio["username"] !== yo.username || propio["email"] !== yo.email)) void validarSesion();
  }, [propio, yo.nombre, yo.username, yo.email]);

  const fields = useMemo<Field[]>(() => [
    { key: "nombre", label: "Nombre", required: true, validate: (v) => (v.length > 150 ? "Hasta 150 caracteres" : undefined) },
    { key: "username", label: "Usuario", required: true, hint: "Entre 3 y 50 caracteres, sin espacios ni @.",
      validate: (v) => (/^[^\s@]{3,50}$/.test(v) ? undefined : "El usuario debe tener entre 3 y 50 caracteres, sin espacios ni @") },
    { key: "email", label: "Email", type: "email", required: true, validate: (v) => (v.length > 150 ? "Hasta 150 caracteres" : undefined) },
    // No se puede cambiar el propio rol (el backend responde 409).
    { key: "rol_id", label: "Rol", type: "select", required: true, optionsFrom: { ruta: "/roles", label: "nombre" }, deshabilitado: (r) => r?.id === yo.id },
    { key: "clave", label: "Contraseña inicial", type: "password", required: true, soloAlta: true, hint: AYUDA_CLAVE, validate: validarClaveNueva },
  ], [yo.id]);

  const reactivar = async (r: Row) => {
    try {
      await editar.mutateAsync({ id: r.id, body: { estado: "Activo" } });
      toast.success("Usuario reactivado");
    } catch (e) { toast.error(mensajeError(e)); }
  };
  const suspender = async () => {
    if (!aSuspender) return;
    setSuspendiendo(true);
    try {
      await editar.mutateAsync({ id: aSuspender.id, body: { estado: "Suspendido" } });
      toast.success("Usuario suspendido");
    } catch (e) { toast.error(mensajeError(e)); }
    finally { setSuspendiendo(false); setASuspender(null); }
  };

  const acciones = (r: Row): Accion[] => {
    const out: Accion[] = [{ label: "Restablecer contraseña", icon: <KeyRound className="size-4" />, onSelect: () => setARestablecer(r) }];
    if (r.id === yo.id) return out; // el propio usuario no puede suspenderse
    if (r["estado"] === "Suspendido") out.push({ label: "Reactivar", icon: <UserCheck className="size-4" />, onSelect: () => void reactivar(r) });
    else out.push({ label: "Suspender", icon: <UserX className="size-4" />, destructive: true, onSelect: () => setASuspender(r) });
    return out;
  };

  return (
    <>
      <CrudPage ruta="/usuarios" title="Usuarios y permisos" entity="usuario"
        description="Personas con acceso al sistema. Creá usuarios, asignales un rol y suspendelos si ya no deben ingresar."
        searchKeys={["nombre", "username", "email"]} filterKey="estado" filterOptions={["Activo", "Suspendido"]}
        sinEliminar rowActions={acciones} fields={fields}
        columns={[
          { key: "nombre", label: "Nombre", className: "font-medium" },
          { key: "rol", label: "Rol" },
          { key: "estado", label: "Estado", badge: true },
          { key: "username", label: "Usuario" },
          { key: "email", label: "Email", className: "break-all" },
          { key: "ultimo_acceso", label: "Último acceso", render: (r) => fechaHora(r["ultimo_acceso"]) },
        ]} />

      <AlertDialog open={!!aSuspender} onOpenChange={(o) => { if (!o && !suspendiendo) setASuspender(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Suspender a {String(aSuspender?.["nombre"] ?? "este usuario")}?</AlertDialogTitle>
            <AlertDialogDescription>El usuario no podrá ingresar y se cerrarán sus sesiones abiertas.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={suspendiendo}>Cancelar</AlertDialogCancel>
            <AlertDialogAction disabled={suspendiendo} className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => { e.preventDefault(); void suspender(); }}>{suspendiendo ? "Suspendiendo…" : "Suspender"}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!aRestablecer} onOpenChange={(o) => !o && setARestablecer(null)}>
        <DialogContent className="flex max-h-[90dvh] flex-col gap-0 sm:max-w-md">
          {aRestablecer && <RestablecerForm key={aRestablecer.id} usuario={aRestablecer} onClose={() => setARestablecer(null)} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

function RestablecerForm({ usuario, onClose }: { usuario: Row; onClose: () => void }) {
  const qc = useQueryClient();
  const [clave, setClave] = useState("");
  const [err, setErr] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const m = validarClaveNueva(clave);
    setErr(m);
    if (m) { document.getElementById("restablecer-clave")?.focus(); return; }
    setGuardando(true);
    try {
      await api<void>(`/usuarios/${usuario.id}/restablecer-clave`, { method: "POST", body: { clave_nueva: clave } });
      await qc.invalidateQueries({ queryKey: ["api"] });
      toast.success("Contraseña restablecida. Comunicásela al usuario.");
      onClose();
    } catch (e2) {
      setFormError(mensajeError(e2));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-col gap-0">
      <DialogHeader className="border-b px-6 py-4">
        <DialogTitle>Restablecer contraseña</DialogTitle>
        <DialogDescription>Definí una contraseña nueva para {String(usuario["nombre"] ?? "el usuario")}. Se cerrarán sus sesiones abiertas.</DialogDescription>
      </DialogHeader>
      <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
        <div className="space-y-1.5">
          <Label htmlFor="restablecer-clave">Contraseña nueva <span className="text-destructive">*</span></Label>
          <PasswordInput id="restablecer-clave" value={clave} onChange={(e) => setClave(e.target.value)} autoComplete="new-password"
            aria-invalid={!!err} aria-describedby={err ? "restablecer-clave-error" : "restablecer-clave-hint"} aria-required />
          {err ? <p id="restablecer-clave-error" className="text-xs text-destructive">{err}</p> : <p id="restablecer-clave-hint" className="text-xs text-muted-foreground">{AYUDA_CLAVE}</p>}
        </div>
        {formError && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{formError}</p>}
      </div>
      <DialogFooter className="border-t px-6 py-4">
        <Button type="button" variant="outline" onClick={onClose} disabled={guardando}>Cancelar</Button>
        <Button type="submit" disabled={guardando}>{guardando ? "Guardando…" : "Restablecer"}</Button>
      </DialogFooter>
    </form>
  );
}
