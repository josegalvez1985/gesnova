import type { ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Minus } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { usePermisos } from "@/lib/auth";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/manual")({
  head: () =>
    seo(
      "Manual de usuario",
      "Primeros pasos, roles, guía por módulo y preguntas frecuentes de GESNOVA.",
    ),
  component: Manual,
});

const INDICE = [
  ["primeros-admin", "Primeros pasos del Administrador"],
  ["primeros-usuario", "Primeros pasos de un usuario nuevo"],
  ["roles", "Roles y permisos"],
  ["modulos", "Guía por módulo"],
  ["acceso", "Contraseñas y acceso"],
  ["faq", "Preguntas frecuentes"],
] as const;

const focus =
  "rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";
const enlace = `font-medium text-primary underline-offset-4 hover:underline ${focus}`;
const trigger = `pointer-coarse:min-h-11 ${focus}`;

type Ruta =
  | "/"
  | "/calendario"
  | "/actividades"
  | "/clientes"
  | "/servicios"
  | "/ordenes"
  | "/mantenimiento"
  | "/equipos"
  | "/productos"
  | "/inventario"
  | "/tecnicos"
  | "/empresas"
  | "/proveedores"
  | "/reportes"
  | "/usuarios"
  | "/configuracion"
  | "/registro"
  | "/cambiar-clave"
  | "/perfil"
  | "/olvide-clave"
  | "/login";
const L = ({ to, children }: { to: Ruta; children: ReactNode }) => (
  <Link to={to} className={enlace}>
    {children}
  </Link>
);

const PASOS_ADMIN: { titulo: string; texto: ReactNode }[] = [
  {
    titulo: "Registrá la empresa",
    texto: (
      <>
        Entrá a <L to="/registro">Registro</L>, cargá los datos de la empresa y los tuyos (el
        registro no pide contraseña) y tocá <strong>Registrar empresa</strong>. Quedás como
        Administrador y te llega una contraseña provisoria por correo (vale 24 horas). Después
        aparece la pantalla <strong>Revisá tu correo</strong>: tocá{" "}
        <strong>Ir a iniciar sesión</strong>, ingresá con tu usuario o correo y la provisoria, y
        definí tu contraseña. El correo, el usuario y el RUC no se pueden repetir en todo el
        sistema.
      </>
    ),
  },
  {
    titulo: "Completá los datos de la empresa",
    texto: (
      <>
        En <L to="/configuracion">Configuración</L> revisá moneda, zona horaria, prefijo de las
        órdenes de trabajo (por ejemplo OT), días de anticipación para las alertas de mantenimiento
        y los datos de contacto.
      </>
    ),
  },
  {
    titulo: "Cargá las sucursales",
    texto: (
      <>
        En <L to="/empresas">Empresas y sucursales</L> agregá tus sedes y depósitos.
      </>
    ),
  },
  {
    titulo: "Creá los usuarios",
    texto: (
      <>
        En <L to="/usuarios">Usuarios y permisos</L> cargá nombre, usuario, correo y rol de cada
        persona. GESNOVA le envía la contraseña provisoria por correo (vale 24 horas); nunca se
        muestra en pantalla. Revisá que el correo esté bien escrito.
      </>
    ),
  },
  {
    titulo: "Cargá los técnicos",
    texto: (
      <>
        En <L to="/tecnicos">Técnicos y colaboradores</L> agregá a quienes hacen los trabajos. Si un
        técnico también va a ingresar al sistema, creá antes su usuario para poder asociarlo.
      </>
    ),
  },
  {
    titulo: "Cargá clientes, servicios y equipos",
    texto: (
      <>
        Primero <L to="/clientes">Clientes</L> y <L to="/servicios">Servicios</L>. Después{" "}
        <L to="/equipos">Equipos</L>: cada equipo se asigna a un cliente, así que el cliente tiene
        que existir antes.
      </>
    ),
  },
  {
    titulo: "Creá la primera orden de trabajo",
    texto: (
      <>
        En <L to="/ordenes">Órdenes de trabajo</L> elegí el cliente, describí el trabajo y, si
        querés, asigná un técnico. Si dejás vacío el número, se genera solo.
      </>
    ),
  },
  {
    titulo: "Programá los mantenimientos",
    texto: (
      <>
        En <L to="/mantenimiento">Mantenimiento</L> elegí el equipo, la frecuencia y la fecha del
        próximo mantenimiento. Los vas a ver también en el <L to="/calendario">Calendario</L>.
      </>
    ),
  },
  {
    titulo: "Revisá el calendario y los reportes",
    texto: (
      <>
        El <L to="/calendario">Calendario</L> muestra las visitas, los mantenimientos programados y
        las órdenes con fecha prevista, por rango de fechas. <L to="/reportes">Reportes</L> muestra
        los indicadores clave del negocio y el desempeño del equipo. Todavía no hay pantalla para
        cargar gastos, así que no se pueden registrar desde la app.
      </>
    ),
  },
];

const ROLES = [
  { rol: "Administrador", ver: true, datos: true, usuarios: true, empresa: true },
  { rol: "Supervisor", ver: true, datos: true, usuarios: false, empresa: false },
  { rol: "Técnico", ver: true, datos: true, usuarios: false, empresa: false },
  { rol: "Administrativo", ver: true, datos: true, usuarios: false, empresa: false },
  { rol: "Solo lectura", ver: true, datos: false, usuarios: false, empresa: false },
] as const;
const COLS_ROL = [
  ["ver", "Consultar"],
  ["datos", "Crear, modificar y eliminar datos"],
  ["usuarios", "Gestionar usuarios"],
  ["empresa", "Modificar datos de la empresa"],
] as const;

const Si = () => (
  <>
    <Check className="size-4 text-success" aria-hidden="true" />
    <span className="sr-only">Sí</span>
  </>
);
const No = () => (
  <>
    <Minus className="size-4 text-muted-foreground" aria-hidden="true" />
    <span className="sr-only">No</span>
  </>
);

const MODULOS: { grupo: string; items: { to: Ruta; titulo: string; texto: string }[] }[] = [
  {
    grupo: "Principal",
    items: [
      {
        to: "/",
        titulo: "Dashboard",
        texto:
          "Resumen del negocio con indicadores y gráficos. Entrá acá para ver cómo va todo de un vistazo.",
      },
      {
        to: "/calendario",
        titulo: "Calendario",
        texto:
          "Visitas, mantenimientos programados y órdenes con fecha prevista, en un calendario.",
      },
      {
        to: "/actividades",
        titulo: "Actividades",
        texto:
          "Visitas, llamadas y tareas de seguimiento. Cargá una actividad con título, responsable y fecha.",
      },
    ],
  },
  {
    grupo: "Gestión",
    items: [
      {
        to: "/clientes",
        titulo: "Clientes",
        texto: "Tu cartera de clientes. Cargalos acá antes de crear equipos u órdenes.",
      },
      {
        to: "/servicios",
        titulo: "Servicios",
        texto: "Catálogo de lo que ofrecés, con categoría, precio y duración estimada.",
      },
      {
        to: "/ordenes",
        titulo: "Órdenes de trabajo",
        texto:
          "Seguimiento de cada trabajo: cliente, técnico, prioridad, estado y monto. Abrí una orden para ver su detalle.",
      },
      {
        to: "/mantenimiento",
        titulo: "Mantenimiento",
        texto:
          "Planes preventivos por equipo, con frecuencia, responsable y fecha del próximo mantenimiento.",
      },
      {
        to: "/equipos",
        titulo: "Equipos",
        texto: "Equipos instalados en tus clientes, con marca, serie y estado.",
      },
      {
        to: "/productos",
        titulo: "Productos",
        texto: "Esta sección todavía no está disponible. El stock se gestiona en Inventario.",
      },
      {
        to: "/inventario",
        titulo: "Inventario",
        texto:
          "Stock de repuestos, insumos y herramientas. Se destacan los que están bajo el mínimo.",
      },
    ],
  },
  {
    grupo: "Organización",
    items: [
      {
        to: "/tecnicos",
        titulo: "Técnicos y colaboradores",
        texto:
          "Las personas que hacen los trabajos, con su especialidad. Podés asociarlos a un usuario del sistema.",
      },
      {
        to: "/empresas",
        titulo: "Empresas y sucursales",
        texto: "Tus sedes, sucursales y depósitos.",
      },
      {
        to: "/proveedores",
        titulo: "Proveedores",
        texto: "Empresas que te abastecen de repuestos e insumos.",
      },
    ],
  },
  {
    grupo: "Administración",
    items: [
      {
        to: "/reportes",
        titulo: "Reportes",
        texto: "Indicadores clave del negocio y desempeño del equipo.",
      },
      {
        to: "/usuarios",
        titulo: "Usuarios y permisos",
        texto:
          "Solo el Administrador: crear usuarios, cambiar roles, suspender cuentas y restablecer contraseñas.",
      },
      {
        to: "/configuracion",
        titulo: "Configuración",
        texto:
          "Datos y preferencias de la empresa. Solo el Administrador puede modificarlos; el resto los ve.",
      },
    ],
  },
];

const FAQ: { q: string; a: ReactNode }[] = [
  {
    q: "No puedo borrar un cliente",
    a: (
      <>
        Un registro con datos asociados no se puede borrar. Por ejemplo, un cliente con órdenes de
        trabajo. En vez de borrarlo, editalo y marcalo como <strong>Inactivo</strong>.
      </>
    ),
  },
  {
    q: "No veo el botón Nuevo (o Editar, o Eliminar)",
    a: (
      <>
        Tu rol es <strong>Solo lectura</strong>, que únicamente consulta. En{" "}
        <L to="/usuarios">Usuarios y permisos</L> y en <L to="/configuracion">Configuración</L> los
        botones de escritura son solo para el Administrador. Pedile a tu Administrador que revise tu
        rol.
      </>
    ),
  },
  {
    q: "Olvidé mi contraseña",
    a: (
      <>
        En <L to="/login">Ingresar</L> tocá <strong>¿Olvidaste tu contraseña?</strong>, escribí tu
        usuario o correo y te enviamos una contraseña temporal por correo. Vale 1 hora, tu
        contraseña actual sigue funcionando hasta que uses la temporal y, al entrar con ella,
        definís una nueva. Si no te llega, pedile a tu Administrador que use{" "}
        <strong>Restablecer contraseña</strong> en Usuarios y permisos.
      </>
    ),
  },
  {
    q: "No tengo mi contraseña provisoria",
    a: (
      <>
        Te la envía GESNOVA a tu correo, al registrar la empresa o cuando tu Administrador te crea
        el usuario. Si no la encontrás o venció, tocá{" "}
        <L to="/olvide-clave">¿Olvidaste tu contraseña?</L> en la pantalla de ingreso: te llega una
        temporal por correo (vale 1 hora) y tu contraseña anterior sigue valiendo hasta que ingreses
        con la temporal. Si tampoco te llega, pedile al Administrador que use{" "}
        <strong>Restablecer contraseña</strong>: en ese caso tu contraseña anterior deja de valer.
      </>
    ),
  },
  {
    q: "Dice que el ingreso está bloqueado",
    a: <>Hubo 5 intentos fallidos seguidos. Esperá 15 minutos y volvé a intentar.</>,
  },
  {
    q: "Dice que mi cuenta está suspendida",
    a: <>Comunicate con el Administrador de tu empresa: solo él puede reactivarla.</>,
  },
  {
    q: "¿Otra empresa puede ver mis datos?",
    a: <>No. Cada empresa ve únicamente sus propios datos.</>,
  },
  {
    q: "¿Puedo cambiar mi propio rol o suspender mi cuenta?",
    a: (
      <>
        No. La pantalla lo impide, y tampoco podés eliminarte ni restablecer tu propia contraseña:
        para cambiarla usá <L to="/perfil">Mi perfil</L>. Eso lo tiene que hacer otro
        Administrador.
      </>
    ),
  },
  {
    q: "¿Por qué no puedo cargar gastos o productos?",
    a: (
      <>
        Todavía no hay pantalla para cargar gastos. Productos todavía no está disponible: el stock
        se gestiona en <L to="/inventario">Inventario</L>.
      </>
    ),
  },
  {
    q: "Me aparece que el correo, el usuario o el RUC ya existe",
    a: (
      <>
        No se pueden repetir en todo el sistema, ni siquiera entre empresas distintas. Revisá que no
        estén ya registrados o usá otros.
      </>
    ),
  },
  {
    q: "No le llegó la contraseña provisoria a un usuario",
    a: (
      <>
        GESNOVA la envía por correo al crear el usuario o al restablecerla; nunca se muestra en
        pantalla. Pedile que revise la carpeta de no deseado y que el correo cargado sea el
        correcto (editalo en Usuarios y permisos) y volvé a usar{" "}
        <strong>Restablecer contraseña</strong>. Un Administrador no puede restablecer su propia
        contraseña: la cambia desde <L to="/perfil">Mi perfil</L>.
      </>
    ),
  },
];

function Seccion({
  id,
  titulo,
  children,
  destacada,
}: {
  id: string;
  titulo: string;
  children: ReactNode;
  destacada?: boolean;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-t`}
      className={`scroll-mt-20 space-y-4 ${destacada ? "rounded-lg ring-2 ring-primary/30 ring-offset-4 ring-offset-background" : ""}`}
    >
      <h2 id={`${id}-t`} className="text-xl font-semibold tracking-tight">
        {titulo}
      </h2>
      {children}
    </section>
  );
}

function Manual() {
  const { isAdmin } = usePermisos();
  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Manual de usuario"
        description="Cómo empezar y cómo usar GESNOVA, paso a paso."
      />

      <div className="space-y-10">
        <nav aria-label="Índice del manual" className="panel p-5">
          <h2 className="text-sm font-semibold">En esta página</h2>
          <ul className="mt-3 grid gap-1 sm:grid-cols-2">
            {INDICE.map(([id, t]) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className={`flex items-center py-2 text-sm text-primary underline-offset-4 hover:underline pointer-coarse:min-h-11 ${focus}`}
                >
                  {t}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <Seccion id="primeros-admin" titulo="Primeros pasos del Administrador" destacada={isAdmin}>
          <p className="text-sm text-muted-foreground">
            {isAdmin ? (
              <Badge className="mr-2">Es tu sección</Badge>
            ) : (
              <Badge variant="secondary" className="mr-2">
                Para el Administrador
              </Badge>
            )}
            Seguí este orden: cada paso se apoya en el anterior.
          </p>
          <ol className="space-y-3">
            {PASOS_ADMIN.map((p, i) => (
              <li key={p.titulo} className="panel flex gap-4 p-4">
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
                >
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <h3 className="font-medium">
                    <span className="sr-only">Paso {i + 1}: </span>
                    {p.titulo}
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">{p.texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </Seccion>

        <Seccion id="primeros-usuario" titulo="Primeros pasos de un usuario nuevo">
          <ol className="space-y-3">
            {[
              [
                "Ingresá con la provisoria",
                <>
                  Te llega una contraseña provisoria a tu correo (al registrar la empresa o cuando
                  tu Administrador te crea el usuario). Entrá en <L to="/login">Ingresar</L> con tu
                  usuario o correo y esa contraseña.
                </>,
              ],
              [
                "Definí tu contraseña",
                <>
                  El sistema te pide una contraseña propia: de 8 a 100 caracteres, con letras y
                  números. Hasta que la definas no podés usar el resto de GESNOVA.
                </>,
              ],
              [
                "Recorré el menú",
                <>
                  En el menú lateral están todos los módulos, agrupados. Empezá por el{" "}
                  <L to="/">Dashboard</L> y mirá la guía por módulo de más abajo. Lo que podés hacer
                  depende de tu rol.
                </>,
              ],
            ].map(([t, d], i) => (
              <li key={i} className="panel flex gap-4 p-4">
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
                >
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <h3 className="font-medium">
                    <span className="sr-only">Paso {i + 1}: </span>
                    {t}
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </Seccion>

        <Seccion id="roles" titulo="Roles y permisos">
          <p className="text-sm text-muted-foreground">
            Cada persona tiene un rol, que define qué puede hacer. Lo asigna el Administrador.
          </p>

          <div className="hidden md:block panel overflow-hidden">
            <Table>
              <TableCaption className="sr-only">Qué puede hacer cada rol</TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">Rol</TableHead>
                  {COLS_ROL.map(([k, t]) => (
                    <TableHead key={k} scope="col" className="text-center">
                      {t}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {ROLES.map((r) => (
                  <TableRow key={r.rol}>
                    <TableCell className="font-medium">{r.rol}</TableCell>
                    {COLS_ROL.map(([k]) => (
                      <TableCell key={k}>
                        <span className="flex justify-center">{r[k] ? <Si /> : <No />}</span>
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul className="grid gap-3 md:hidden">
            {ROLES.map((r) => (
              <li key={r.rol}>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">{r.rol}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <dl className="space-y-2 text-sm">
                      {COLS_ROL.map(([k, t]) => (
                        <div key={k} className="flex items-center justify-between gap-3">
                          <dt className="text-muted-foreground">{t}</dt>
                          <dd className="flex shrink-0 items-center">{r[k] ? <Si /> : <No />}</dd>
                        </div>
                      ))}
                    </dl>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted-foreground">
            Supervisor, Técnico y Administrativo trabajan con los datos del día a día, pero no
            administran usuarios ni la empresa. El rol Solo lectura únicamente consulta.
          </p>
        </Seccion>

        <Seccion id="modulos" titulo="Guía por módulo">
          <p className="text-sm text-muted-foreground">
            Tocá un módulo para ver para qué sirve. El nombre te lleva a la pantalla.
          </p>
          {MODULOS.map((g) => (
            <div key={g.grupo} className="space-y-2">
              <h3 className="text-sm font-semibold text-muted-foreground">{g.grupo}</h3>
              <Accordion type="multiple" className="panel px-4">
                {g.items.map((m) => (
                  <AccordionItem key={m.to} value={m.to} className="last:border-b-0">
                    <AccordionTrigger className={trigger}>{m.titulo}</AccordionTrigger>
                    <AccordionContent>
                      <p className="text-sm text-muted-foreground">{m.texto}</p>
                      <p className="mt-2 text-sm">
                        <L to={m.to}>Ir a {m.titulo}</L>
                      </p>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          ))}
        </Seccion>

        <Seccion id="acceso" titulo="Contraseñas y acceso">
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              [
                "Cambiar tu contraseña",
                <>
                  Abrí el menú con tu nombre, arriba a la derecha, y elegí{" "}
                  <L to="/perfil">Mi perfil</L>. En "Cambiar contraseña" necesitás la actual. La
                  nueva lleva de 8 a 100 caracteres, con letras y números. Al guardar se cierran tus
                  otras sesiones abiertas.
                </>,
              ],
              [
                "Provisoria vencida",
                <>
                  La provisoria vale 24 horas. Si venció, pedí una temporal con{" "}
                  <strong>¿Olvidaste tu contraseña?</strong> en <L to="/login">Ingresar</L>, o pedile
                  al Administrador que use <strong>Restablecer contraseña</strong> en Usuarios y
                  permisos: esa última deja de valer tu contraseña anterior. Él no puede hacerlo con
                  su propia cuenta: la cambia desde Mi perfil.
                </>,
              ],
              [
                "Olvidé mi contraseña",
                <>
                  En <L to="/login">Ingresar</L> elegí <strong>¿Olvidaste tu contraseña?</strong> y
                  te enviamos una temporal por correo. Vale 1 hora; tu contraseña actual sigue
                  valiendo hasta que entres con la temporal, y ahí definís una nueva.
                </>,
              ],
              [
                "Bloqueo por intentos",
                <>
                  Cinco intentos fallidos bloquean el ingreso durante 15 minutos. Esperá y volvé a
                  intentar.
                </>,
              ],
              [
                "Ayuda y sugerencias",
                <>
                  En <L to="/perfil">Mi perfil</L>, en "Ayuda y sugerencias", elegí el motivo
                  (ayuda, sugerencia, mejora o error) y tocá <strong>Escribir correo</strong>. En{" "}
                  <L to="/login">Ingresar</L> está el enlace <strong>Escribinos</strong>. Si no se
                  abre tu programa de correo, copiá la dirección que aparece en el panel.
                </>,
              ],
              [
                "Cuenta suspendida",
                <>
                  Una cuenta suspendida no puede entrar. Solo el Administrador puede reactivarla.
                </>,
              ],
              [
                "Duración de la sesión",
                <>
                  Con <strong>Mantener la sesión iniciada</strong> dura 30 días; si no la marcás, 8
                  horas. Marcala solo en un equipo tuyo.
                </>,
              ],
            ].map(([t, d], i) => (
              <Card key={i}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">
                    <h3>{t}</h3>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-sm">{d}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </Seccion>

        <Seccion id="faq" titulo="Preguntas frecuentes">
          <Accordion type="multiple" className="panel px-4">
            {FAQ.map((f, i) => (
              <AccordionItem key={f.q} value={`faq-${i}`} className="last:border-b-0">
                <AccordionTrigger className={trigger}>{f.q}</AccordionTrigger>
                <AccordionContent>
                  <p className="text-sm text-muted-foreground">{f.a}</p>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Seccion>
      </div>
    </div>
  );
}
