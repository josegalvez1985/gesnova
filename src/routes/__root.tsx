import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useRef, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { AppShell } from "@/components/app/AppShell";
import { patchUsuario, useSession } from "@/lib/auth";
import { usePerfil } from "@/lib/queries";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { Toaster } from "@/components/ui/sonner";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href={import.meta.env.BASE_URL}
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "GESNOVA — Gestión de operaciones y servicios" },
      { name: "description", content: "Plataforma SaaS para gestionar clientes, órdenes de trabajo, mantenimientos, equipos y técnicos." },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: `${import.meta.env.BASE_URL}favicon.ico`, type: "image/x-icon" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: `try{Object.keys(localStorage).forEach(function(k){if(k.indexOf("nexora:")===0){localStorage.setItem("gesnova:"+k.slice(7),localStorage.getItem(k));localStorage.removeItem(k)}});if(localStorage.getItem("gesnova:theme")==="dark")document.documentElement.classList.add("dark")}catch(e){}` }} />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Gate />
      <Toaster richColors position="top-right" />
    </QueryClientProvider>
  );
}

function Gate() {
  const session = useSession();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const qc = useQueryClient();
  const isLogin = path === "/login" || path === "/registro" || path === "/olvide-clave";
  const isClave = path === "/cambiar-clave";
  const obligada = !!session?.usuario.cambiar_clave;
  const perfil = usePerfil();

  // Sin sesión: a /login y limpiar los datos en caché de la sesión anterior.
  useEffect(() => {
    if (session === null) {
      qc.clear();
      if (!isLogin) navigate({ to: "/login" });
    }
  }, [session, isLogin, navigate, qc]);

  // Cambio de sesión a otra no nula (p. ej. llega por otra pestaña): descarta el caché del usuario anterior.
  const token = session?.token;
  const previo = useRef(token);
  useEffect(() => {
    if (previo.current && token && previo.current !== token) qc.clear();
    if (token) previo.current = token;
  }, [token, qc]);

  // Contraseña provisoria pendiente: solo se puede usar la pantalla de cambio.
  useEffect(() => {
    if (obligada && !isClave && !isLogin) navigate({ to: "/cambiar-clave" });
  }, [obligada, isClave, isLogin, navigate]);

  // Revalida la sesión al cargar (auth/yo) y sincroniza los datos del usuario.
  useEffect(() => { if (perfil.data) patchUsuario(perfil.data); }, [perfil.data]);

  // Hidratando: igual al shell prerenderizado (que es el de "/") para evitar el error de hidratación #418.
  if (session === undefined) return <div className="min-h-screen bg-background" />;
  if (isLogin) return <Outlet />;
  if (!session) return <div className="min-h-screen bg-background" />;
  if (isClave) return <Outlet />;
  if (obligada) return <div className="min-h-screen bg-background" />;
  return <AppShell><Outlet /></AppShell>;
}
