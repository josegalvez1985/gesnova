import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Eye, EyeOff, Loader2, MonitorDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { AuthLayout, authInput } from "@/components/app/AuthLayout";
import { ApiError, borrarMotivo, leerSesion, motivoCierre } from "@/lib/api";
import { login } from "@/lib/auth";
import { useInstalarApp } from "@/components/app/InstalarApp";
import { EnlaceReporte } from "@/components/app/EnviarSugerencia";
import { PrimerosPasos } from "@/components/app/PrimerosPasos";

export const Route = createFileRoute("/login")({
  validateSearch: (s: Record<string, unknown>): { usuario?: string } =>
    typeof s["usuario"] === "string" ? { usuario: s["usuario"] } : {},
  head: () => ({
    meta: [
      { title: "Iniciar sesión — GESNOVA" },
      { name: "description", content: "Ingresá a GESNOVA para gestionar clientes, órdenes de trabajo y mantenimientos." },
      { property: "og:title", content: "Iniciar sesión — GESNOVA" },
      { property: "og:description", content: "Ingresá a tu panel de operaciones GESNOVA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LoginPage,
});

type Errores = { usuario?: string; clave?: string };

function LoginPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [usuario, setUsuario] = useState(search.usuario ?? "");
  const [clave, setClave] = useState("");
  const [recordar, setRecordar] = useState(false);
  const [show, setShow] = useState(false);
  const [errs, setErrs] = useState<Errores>({});
  const [err, setErr] = useState<string | null>(() => motivoCierre());
  const [loading, setLoading] = useState(false);
  const pwa = useInstalarApp();

  useEffect(() => { if (leerSesion()) navigate({ to: "/" }); }, [navigate]);
  useEffect(() => { borrarMotivo(); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    const u = usuario.trim();
    const v: Errores = {};
    if (!u || u.length > 100) v.usuario = "Ingresá tu usuario o correo (hasta 100 caracteres).";
    if (!clave || clave.length > 100) v.clave = "Ingresá tu contraseña (hasta 100 caracteres).";
    setErrs(v);
    const primero = Object.keys(v)[0];
    if (primero) { document.getElementById(primero)?.focus(); return; }

    setLoading(true);
    try {
      await login({ usuario: u, clave, recordar });
      navigate({ to: "/" });
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Ocurrió un error, intentá de nuevo");
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <form onSubmit={submit} noValidate className="w-full max-w-sm space-y-5">
        <div>
          <h2 className="text-2xl font-bold">Iniciar sesión</h2>
          <p className="mt-1 text-sm text-muted-foreground">Ingresá con tu usuario o correo y tu contraseña.</p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="usuario">Usuario o correo</Label>
          <Input id="usuario" className={authInput} value={usuario} onChange={(e) => setUsuario(e.target.value)}
            autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="ana o ana@empresa.com"
            aria-invalid={!!errs.usuario} aria-describedby={errs.usuario ? "usuario-error" : undefined} />
          {errs.usuario && <p id="usuario-error" className="text-xs text-destructive">{errs.usuario}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="clave">Contraseña</Label>
          <div className="relative">
            <Input id="clave" type={show ? "text" : "password"} className={authInput + " pr-11"} value={clave} onChange={(e) => setClave(e.target.value)}
              autoComplete="current-password" placeholder="••••••••"
              aria-invalid={!!errs.clave} aria-describedby={errs.clave ? "clave-error" : undefined} />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"} aria-pressed={show}
              className="absolute right-1 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 pointer-coarse:size-11">
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {errs.clave && <p id="clave-error" className="text-xs text-destructive">{errs.clave}</p>}
          <details className="text-sm">
            <summary className="inline-flex cursor-pointer items-center rounded-sm text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 pointer-coarse:min-h-11">¿Olvidaste tu contraseña?</summary>
            <div className="mt-2 space-y-2 rounded-md border bg-muted/50 px-3 py-2 text-muted-foreground">
              <p>Pedile al administrador de tu empresa que te la restablezca desde <span className="font-medium text-foreground">Usuarios</span>. Te va a dar una contraseña provisoria: después de ingresar, cambiala desde <span className="font-medium text-foreground">Mi perfil</span>.</p>
              <p>Si sos el único administrador, <EnlaceReporte tipo="Mensaje">escribinos</EnlaceReporte> desde el correo de tu cuenta.</p>
            </div>
          </details>
        </div>

        <div className="flex items-center gap-2 pointer-coarse:min-h-11">
          <Checkbox id="recordar" checked={recordar} onCheckedChange={(c) => setRecordar(c === true)} className="focus-visible:ring-2 focus-visible:ring-offset-2 pointer-coarse:size-5" />
          <Label htmlFor="recordar" className="font-normal">Mantener la sesión iniciada por 30 días</Label>
        </div>

        {err && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{err}</p>}

        <Button type="submit" disabled={loading} className="h-10 w-full pointer-coarse:min-h-11">
          {loading && <Loader2 className="size-4 animate-spin" />}Ingresar
        </Button>

        {pwa.visible && (
          <Button type="button" variant="ghost" onClick={() => void pwa.onInstalar()} className="w-full pointer-coarse:min-h-11">
            <MonitorDown className="size-4" />Instalar app
          </Button>
        )}
        <PrimerosPasos />
        <p className="text-center text-sm text-muted-foreground">
          ¿Tu empresa todavía no usa GESNOVA?{" "}
          <Link to="/registro" className="rounded-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Registrala</Link>
        </p>
        <div className="text-center"><EnlaceReporte tipo="Mensaje">Reportar un problema o sugerencia</EnlaceReporte></div>
      </form>
      {pwa.dialogo}
    </AuthLayout>
  );
}
