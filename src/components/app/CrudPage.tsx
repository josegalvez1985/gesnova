import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Plus, Search, Pencil, Trash2, Eye, ChevronLeft, ChevronRight, MoreHorizontal, Inbox, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { PageHeader } from "./PageHeader";
import { StatusBadge } from "./StatusBadge";
import { armarCuerpo, inicial } from "@/lib/crud-body";
import { mensajeError, useApiQuery, useRecurso, type Row } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { useSession } from "@/lib/auth";
import { PasswordInput } from "./PasswordInput";

export type { Row };

/** Opciones de un select que vienen de otro endpoint (FK): se envía el `id` numérico. */
export type OptionsFrom = { ruta: string; label: string | ((r: Row) => string) };

/** Acción extra del menú de una fila (p. ej. Suspender). */
export type Accion = { label: string; icon?: ReactNode; destructive?: boolean; onSelect: () => void };

export type Field = {
  key: string; label: string; type?: "text" | "number" | "email" | "date" | "select" | "textarea" | "password";
  /** Opciones fijas de un select (deben coincidir con las del backend). */
  options?: string[];
  /** Opciones de un select desde la API (FK). */
  optionsFrom?: OptionsFrom;
  required?: boolean; full?: boolean;
  /** El backend acepta null: al editar, vaciar el campo manda null. */
  nullable?: boolean;
  /** number: solo enteros. */
  integer?: boolean;
  /** Valor inicial de un select al crear (por defecto, la primera opción). */
  defaultValue?: string;
  /** Texto de la opción vacía en un select opcional con `optionsFrom` (ej. "Sin asignar"). */
  emptyLabel?: string;
  /** Solo se muestra y se envía al crear (p. ej. la contraseña inicial). */
  soloAlta?: boolean;
  /** Campo deshabilitado para esa fila (null = alta). */
  deshabilitado?: (r: Row | null) => boolean;
  /** Ayuda bajo el campo. */
  hint?: string;
  /** Validación extra con el valor ya recortado (en password, sin recortar). Devuelve el mensaje de error. */
  validate?: (v: string) => string | undefined;
};
export type Column = { key: string; label: string; render?: (r: Row) => ReactNode; badge?: boolean; className?: string };

type Props = {
  /** Ruta de la API del recurso, p. ej. "/clientes". */
  ruta: string; title: string; description: string; entity: string;
  columns: Column[]; fields: Field[]; searchKeys: string[];
  filterKey?: string;
  /** Si se omite, se arman con los valores distintos de `filterKey` en los datos. */
  filterOptions?: string[];
  onView?: (r: Row) => void; initialQuery?: string; extra?: ReactNode; pageSize?: number;
  derive?: (r: Row) => Row;
  /** Aviso extra en la confirmación de borrado (p. ej. borrado en cascada). */
  deleteWarning?: string;
  /** Acciones extra en el menú de cada fila. */
  rowActions?: (r: Row) => Accion[];
  /** El recurso no tiene DELETE en la API: oculta "Eliminar". */
  sinEliminar?: boolean;
};

const sel = "h-9 rounded-md border bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 pointer-coarse:min-h-11 pointer-coarse:text-base";
const ring = "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";
const show = (v: unknown) => (v === null || v === undefined || v === "" ? "—" : String(v));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function CrudPage(p: Props) {
  const { items, cargando, error, refetch, crear, editar, borrar } = useRecurso(p.ruta);
  const [q, setQ] = useState(p.initialQuery ?? "");
  const [filter, setFilter] = useState("Todos");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Row | null | "new">(null);
  const [toDelete, setToDelete] = useState<Row | null>(null);
  const [deleting, setDeleting] = useState(false);
  // El backend responde 403 a toda escritura del rol "Solo lectura": no se ofrece.
  const puedeEscribir = useSession()?.rol !== "Solo lectura";
  const size = p.pageSize ?? 8;
  const nameKey = p.searchKeys[0] ?? "id";
  const firstCol = p.columns[0];

  const derived = useMemo(() => (p.derive ? items.map(p.derive) : items), [items, p.derive]);
  const filterOptions = useMemo(
    () => p.filterOptions ?? (p.filterKey ? [...new Set(derived.map((r) => r[p.filterKey!]).filter((v): v is string => typeof v === "string" && v !== ""))].sort() : []),
    [derived, p.filterOptions, p.filterKey],
  );
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return derived.filter((r) =>
      (!t || p.searchKeys.some((k) => String(r[k] ?? "").toLowerCase().includes(t))) &&
      (filter === "Todos" || !p.filterKey || r[p.filterKey] === filter));
  }, [derived, q, filter, p.searchKeys, p.filterKey]);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const cur = Math.min(page, pages);
  const shown = rows.slice((cur - 1) * size, cur * size);
  const hayDatos = items.length > 0;

  const cell = (r: Row, c: Column) => (c.render ? c.render(r) : c.badge && r[c.key] ? <StatusBadge value={String(r[c.key])} /> : show(r[c.key]));
  const menu = (r: Row, mobile: boolean) => {
    const extras = p.rowActions?.(r) ?? [];
    const puedeBorrar = puedeEscribir && !p.sinEliminar;
    if (!p.onView && !puedeEscribir && !extras.length) return null;
    return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn("rounded-md text-muted-foreground hover:bg-muted pointer-coarse:min-h-11 pointer-coarse:min-w-11 pointer-coarse:inline-flex pointer-coarse:items-center pointer-coarse:justify-center", ring, mobile ? "p-2" : "p-1.5")} aria-label={`Acciones de ${show(r[nameKey])}`}>
        <MoreHorizontal className={mobile ? "size-5" : "size-4"} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {p.onView && <DropdownMenuItem onClick={() => p.onView?.(r)}><Eye className="size-4" /> Ver detalle</DropdownMenuItem>}
        {puedeEscribir && <DropdownMenuItem onClick={() => setEditing(r)}><Pencil className="size-4" /> Editar</DropdownMenuItem>}
        {extras.map((a) => (
          <DropdownMenuItem key={a.label} className={a.destructive ? "text-destructive focus:text-destructive" : undefined} onClick={a.onSelect}>{a.icon} {a.label}</DropdownMenuItem>
        ))}
        {puedeBorrar && <DropdownMenuSeparator />}
        {puedeBorrar && <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setToDelete(r)}><Trash2 className="size-4" /> Eliminar</DropdownMenuItem>}
      </DropdownMenuContent>
    </DropdownMenu>
    );
  };

  const confirmarBorrado = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await borrar.mutateAsync(toDelete.id);
      toast.success(`${cap(p.entity)} eliminado`);
    } catch (e) {
      toast.error(mensajeError(e));
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  };

  return (
    <div>
      <PageHeader title={p.title} description={p.description}
        actions={puedeEscribir ? <Button onClick={() => setEditing("new")}><Plus className="size-4" /> Nuevo {p.entity}</Button> : undefined} />
      {p.extra}
      <div className="panel overflow-hidden">
        <div className="flex flex-col gap-2 border-b p-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Buscar…" aria-label="Buscar registros" className="pl-9 pointer-coarse:min-h-11" />
          </div>
          {p.filterKey && filterOptions.length > 0 && (
            <div className="flex flex-wrap gap-1" role="group" aria-label="Filtros">
              {["Todos", ...filterOptions].map((o) => (
                <button key={o} type="button" onClick={() => { setFilter(o); setPage(1); }} aria-pressed={filter === o}
                  className={cn("rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors pointer-coarse:min-h-11 pointer-coarse:px-3 pointer-coarse:text-sm", ring, filter === o ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}>{o}</button>
              ))}
            </div>
          )}
          <span className="text-xs text-muted-foreground sm:ml-auto" aria-live="polite">{cargando ? "Cargando…" : `${rows.length} registros`}</span>
        </div>

        {cargando ? (
          <div className="space-y-2 p-3" role="status" aria-label={`Cargando ${p.title}`}>
            {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-12 w-full" />)}
          </div>
        ) : error ? (
          <div role="alert" className="flex flex-col items-center gap-3 px-4 py-16 text-center">
            <TriangleAlert className="size-8 text-destructive" aria-hidden="true" />
            <p className="max-w-md text-sm text-muted-foreground">{error.message}</p>
            <Button variant="outline" onClick={refetch}>Reintentar</Button>
          </div>
        ) : (
          <>
            {/* Vista de escritorio: tabla */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">Lista de {p.title}</caption>
                <thead>
                  <tr className="border-b bg-muted/50 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                    {p.columns.map((c) => <th key={c.key} scope="col" className="whitespace-nowrap px-4 py-2.5 font-semibold">{c.label}</th>)}
                    <th scope="col" className="w-12 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => (
                    <tr key={r.id} className="group border-b last:border-0 hover:bg-muted/40">
                      {p.columns.map((c) => <td key={c.key} className={cn("px-4 py-3", c.className)}>{cell(r, c)}</td>)}
                      <td className="px-2 text-center">{menu(r, false)}</td>
                    </tr>
                  ))}
                  {!shown.length && (
                    <tr><td colSpan={p.columns.length + 1} className="py-16 text-center text-muted-foreground">
                      <Inbox className="mx-auto mb-2 size-8 opacity-40" aria-hidden="true" />
                      {!hayDatos ? <>Todavía no hay registros. {puedeEscribir ? <>Creá el primero con “Nuevo {p.entity}”. <Button variant="link" onClick={() => setEditing("new")}>Crear el primero</Button></> : null}</> : <>No hay coincidencias. Probá otros filtros. <Button variant="link" onClick={() => { setQ(""); setFilter("Todos"); }}>Limpiar filtros</Button></>}
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Vista móvil: tarjetas */}
            <div className="md:hidden space-y-2 p-3">
              {shown.length > 0 ? shown.map((r) => (
                <div key={r.id} className="flex items-start justify-between gap-3 rounded-lg border bg-card/50 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium line-clamp-2">{firstCol ? show(r[firstCol.key]) : ""}</p>
                    {p.columns.slice(1, 3).map((c) => (
                      <p key={c.key} className="mt-1 text-xs text-muted-foreground">
                        <span className="font-medium">{c.label}:</span> {cell(r, c)}
                      </p>
                    ))}
                  </div>
                  {menu(r, true)}
                </div>
              )) : (
                <div className="flex flex-col items-center justify-center gap-2 py-8 text-center text-muted-foreground">
                  <Inbox className="size-8 opacity-40" aria-hidden="true" />
                  {!hayDatos ? <>
                    <p>Todavía no hay registros.{puedeEscribir ? " Creá el primero." : ""}</p>
                    {puedeEscribir && <Button size="sm" onClick={() => setEditing("new")}>Crear el primero</Button>}
                  </> : <>
                    <p>No hay coincidencias. Probá otros filtros.</p>
                    <Button size="sm" variant="outline" onClick={() => { setQ(""); setFilter("Todos"); }}>Limpiar filtros</Button>
                  </>}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t px-4 py-2.5 text-xs text-muted-foreground">
              <span>Página {cur} de {pages}</span>
              <div className="flex gap-1">
                <Button variant="outline" size="sm" className="pointer-coarse:min-h-11 pointer-coarse:min-w-11" disabled={cur <= 1} onClick={() => setPage(cur - 1)} aria-label="Página anterior"><ChevronLeft className="size-4" /></Button>
                <Button variant="outline" size="sm" className="pointer-coarse:min-h-11 pointer-coarse:min-w-11" disabled={cur >= pages} onClick={() => setPage(cur + 1)} aria-label="Página siguiente"><ChevronRight className="size-4" /></Button>
              </div>
            </div>
          </>
        )}
      </div>

      <EntityForm open={editing !== null} initial={editing === "new" ? null : editing} fields={p.fields} entity={p.entity}
        onClose={() => setEditing(null)}
        onSave={async (body) => {
          if (editing && editing !== "new") {
            if (Object.keys(body).length === 0) { toast.info("No hay cambios para guardar"); setEditing(null); return; }
            await editar.mutateAsync({ id: editing.id, body });
            toast.success(`${cap(p.entity)} actualizado`);
          } else {
            const nuevo = await crear.mutateAsync(body);
            const asignado = nuevo?.["codigo"] != null ? ` (código ${nuevo["codigo"]})` : nuevo?.["numero"] != null ? ` (${nuevo["numero"]})` : "";
            toast.success(`${cap(p.entity)} creado correctamente${asignado}`);
          }
          setEditing(null);
        }} />

      <AlertDialog open={!!toDelete} onOpenChange={(o) => { if (!o && !deleting) setToDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar este {p.entity}?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. Se eliminará “{show(toDelete?.[nameKey])}”.{p.deleteWarning ? ` ${p.deleteWarning}` : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction disabled={deleting} className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => { e.preventDefault(); void confirmarBorrado(); }}>{deleting ? "Eliminando…" : "Eliminar"}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function EntityForm({ open, initial, fields, entity, onClose, onSave }: {
  open: boolean; initial: Row | null; fields: Field[]; entity: string; onClose: () => void;
  /** Recibe el cuerpo a enviar (al editar, solo lo que cambió). Si lanza, el diálogo queda abierto con el error. */
  onSave: (d: Record<string, unknown>) => Promise<void>;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 sm:max-w-xl">
        {open && <FormBody key={initial?.id ?? "new"} initial={initial} fields={fields} entity={entity} onClose={onClose} onSave={onSave} />}
      </DialogContent>
    </Dialog>
  );
}

function FormBody({ initial, fields: todos, entity, onClose, onSave }: Omit<Parameters<typeof EntityForm>[0], "open">) {
  const fields = useMemo(() => todos.filter((f) => !(initial && f.soloAlta)), [todos, initial]);
  const [data, setData] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((f) => [f.key, inicial(f, initial)])));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const id = (k: string) => `campo-${k}`;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    fields.forEach((f) => {
      // Las contraseñas no se recortan: los espacios cuentan.
      const v = f.type === "password" ? (data[f.key] ?? "") : (data[f.key] ?? "").trim();
      if (f.required && !v) errs[f.key] = "Este campo es obligatorio";
      else if (f.type === "email" && v && !/^\S+@\S+\.\S+$/.test(v)) errs[f.key] = "Email inválido";
      else if (f.type === "number" && v && !(f.integer ? /^\d+$/ : /^\d+([.,]\d{1,2})?$/).test(v)) errs[f.key] = f.integer ? "Debe ser un número entero, sin signo" : "Debe ser un número positivo con hasta 2 decimales";
      else if (f.validate && v) { const m = f.validate(v); if (m) errs[f.key] = m; }
    });
    setErrors(errs);
    setFormError(null);
    const first = fields.find((f) => errs[f.key]);
    if (first) {
      toast.error("Revisá los campos marcados");
      requestAnimationFrame(() => document.getElementById(id(first.key))?.focus());
      return;
    }
    setSaving(true);
    try {
      await onSave(armarCuerpo(fields, data, initial));
    } catch (err) {
      const msg = mensajeError(err);
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const set = (k: string, v: string) => setData((d) => ({ ...d, [k]: v }));

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-col gap-0">
      <DialogHeader className="border-b px-6 py-4">
        <DialogTitle>{initial ? `Editar ${entity}` : `Nuevo ${entity}`}</DialogTitle>
        <DialogDescription>Completá los datos. Los campos con * son obligatorios.</DialogDescription>
      </DialogHeader>
      <div className="flex-1 overflow-y-auto">
        <div className="grid gap-4 px-6 py-5 sm:grid-cols-2">
          {fields.map((f) => {
            const err = errors[f.key];
            const desc = err ? `${id(f.key)}-error` : f.hint ? `${id(f.key)}-hint` : undefined;
            const off = f.deshabilitado?.(initial) ?? false;
            return (
              <div key={f.key} className={cn("space-y-1.5", (f.full || f.type === "textarea") && "sm:col-span-2")}>
                <Label htmlFor={id(f.key)}>{f.label}{f.required && <span className="text-destructive"> *</span>}</Label>
                {f.type === "select" ? (
                  <SelectInput f={f} id={id(f.key)} value={data[f.key] ?? ""} onChange={(v) => set(f.key, v)} invalid={!!err} describedBy={desc} disabled={off} />
                ) : f.type === "password" ? (
                  <PasswordInput id={id(f.key)} value={data[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)} autoComplete="new-password" aria-invalid={!!err} aria-describedby={desc} aria-required={f.required} />
                ) : f.type === "textarea" ? (
                  <Textarea id={id(f.key)} value={data[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)} aria-invalid={!!err} aria-describedby={desc} aria-required={f.required} />
                ) : (
                  <Input id={id(f.key)} type={f.type === "number" ? "text" : f.type ?? "text"} inputMode={f.type === "number" ? "decimal" : undefined}
                    value={data[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)} aria-invalid={!!err} aria-describedby={desc} aria-required={f.required} disabled={off}
                    className={cn("pointer-coarse:min-h-11", err && "border-destructive focus-visible:ring-destructive/30")} />
                )}
                {f.hint && !err && <p id={`${id(f.key)}-hint`} className="text-xs text-muted-foreground">{f.hint}</p>}
                {err && <p id={`${id(f.key)}-error`} className="text-xs text-destructive">{err}</p>}
              </div>
            );
          })}
        </div>
        {formError && <p role="alert" className="mx-6 mb-5 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{formError}</p>}
      </div>
      <DialogFooter className="border-t px-6 py-4">
        <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Cancelar</Button>
        <Button type="submit" disabled={saving}>{saving ? "Guardando…" : "Guardar"}</Button>
      </DialogFooter>
    </form>
  );
}

function SelectInput({ f, id, value, onChange, invalid, describedBy, disabled }: {
  f: Field; id: string; value: string; onChange: (v: string) => void; invalid: boolean; describedBy: string | undefined; disabled: boolean;
}) {
  const cls = cn(sel, "w-full", invalid && "border-destructive");
  if (f.optionsFrom) return <FkSelect f={f} from={f.optionsFrom} id={id} value={value} onChange={onChange} className={cls} invalid={invalid} describedBy={describedBy} disabled={disabled} />;
  return (
    <select id={id} className={cls} value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} aria-invalid={invalid} aria-describedby={describedBy} aria-required={f.required}>
      {(f.options ?? []).map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

function FkSelect({ f, from, id, value, onChange, className, invalid, describedBy, disabled }: {
  f: Field; from: OptionsFrom; id: string; value: string; onChange: (v: string) => void; className: string; invalid: boolean; describedBy: string | undefined; disabled: boolean;
}) {
  const q = useApiQuery<Row[]>(from.ruta);
  const label = (r: Row) => (typeof from.label === "function" ? from.label(r) : show(r[from.label]));
  const lista = q.data ?? [];
  return (
    <>
      <select id={id} className={className} value={value} onChange={(e) => onChange(e.target.value)} disabled={q.isPending || disabled} aria-invalid={invalid} aria-describedby={describedBy} aria-required={f.required}>
        <option value="">{q.isPending ? "Cargando…" : f.emptyLabel ?? "Elegí una opción…"}</option>
        {lista.map((r) => <option key={r.id} value={String(r.id)}>{label(r)}</option>)}
        {/* El valor actual puede no estar en la lista (p. ej. mientras recarga): se conserva para no perderlo al editar */}
        {value && !lista.some((r) => String(r.id) === value) && !q.isPending && <option value={value}>{`#${value}`}</option>}
      </select>
      {q.isError && (
        <p role="alert" className="text-xs text-destructive">
          No se pudieron cargar las opciones. <button type="button" className={cn("underline", ring)} onClick={() => void q.refetch()}>Reintentar</button>
        </p>
      )}
      {!q.isPending && !q.isError && lista.length === 0 && f.required && (
        <p className="text-xs text-muted-foreground">Todavía no hay opciones. Cargalas primero en su pantalla.</p>
      )}
    </>
  );
}
