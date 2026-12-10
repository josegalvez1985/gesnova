import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Plus, Search, Pencil, Trash2, Eye, ChevronLeft, ChevronRight, MoreHorizontal, Inbox, Loader2, TriangleAlert, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { PageHeader } from "./PageHeader";
import { StatusBadge } from "./StatusBadge";
import { type Row, mensajeError } from "@/lib/api";
import { usePermisos } from "@/lib/auth";
import { useCrud, useLista, type Option } from "@/lib/queries";
import { cn } from "@/lib/utils";

export type FieldOption = string | Option;
export type Field = {
  key: string; label: string; type?: "text" | "number" | "email" | "date" | "select" | "textarea";
  /** Para select: texto simple o {value, label} (por ejemplo {value: id, label: nombre}). */
  options?: FieldOption[];
  /** Para select opcional: texto de la opción vacía (por ejemplo "Sin asignar"). */
  blank?: string;
  required?: boolean; full?: boolean; hint?: string; max?: number;
  /** Valor inicial en el alta (por defecto, la primera opción). */
  defecto?: string;
  /** Devuelve un mensaje de error o undefined si el valor es válido. */
  validate?: (v: string) => string | undefined;
  /** Devuelve el motivo si el campo no se puede editar para este registro. */
  bloqueado?: (initial: Row | null) => string | undefined;
};
export type Column = { key: string; label: string; render?: (r: Row) => ReactNode; badge?: boolean; className?: string };

type Props = {
  /** Recurso de la API (por ejemplo "clientes"). */
  resource: string; title: string; description: string; entity: string; femenino?: boolean;
  columns: Column[]; fields: Field[]; searchKeys: string[];
  filterKey?: string; filterOptions?: string[];
  onView?: (r: Row) => void; initialQuery?: string; extra?: ReactNode; pageSize?: number;
  /** Solo el Administrador escribe (usuarios). */
  admin?: boolean;
  canEditRow?: (r: Row) => boolean; canDeleteRow?: (r: Row) => boolean;
  /** Acciones extra del menú de cada fila (DropdownMenuItem). Solo se muestran a quien puede escribir. */
  rowActions?: (r: Row) => ReactNode;
  onCreated?: (r: Row) => void;
};

const sel = "h-9 rounded-md border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 pointer-coarse:min-h-11 pointer-coarse:text-base";
const trigger = "grid place-items-center rounded-md p-1.5 text-muted-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11 pointer-coarse:min-w-11";

const norm = (o: FieldOption): Option => (typeof o === "string" ? { value: o, label: o } : o);

export function CrudPage(p: Props) {
  const { canWrite, isAdmin } = usePermisos();
  const puede = p.admin ? isAdmin : canWrite;
  const lista = useLista(p.resource);
  const { crear, actualizar, eliminar } = useCrud(p.resource);
  const [q, setQ] = useState(p.initialQuery ?? "");
  const [filter, setFilter] = useState("Todos");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Row | null | "new">(null);
  const [toDelete, setToDelete] = useState<Row | null>(null);
  const size = p.pageSize ?? 8;
  const items = lista.data;
  const f = p.femenino;
  const este = f ? "esta" : "este";

  const rows = useMemo(() => {
    const t = q.toLowerCase();
    return (items ?? []).filter((r) =>
      (!t || p.searchKeys.some((k) => String(r[k] ?? "").toLowerCase().includes(t))) &&
      (filter === "Todos" || !p.filterKey || r[p.filterKey] === filter));
  }, [items, q, filter]); // eslint-disable-line react-hooks/exhaustive-deps
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const cur = Math.min(page, pages);
  const shown = rows.slice((cur - 1) * size, cur * size);
  const showActions = puede || !!p.onView;
  const nuevo = () => setEditing("new");

  const guardar = async (data: Record<string, unknown>) => {
    if (editing && editing !== "new") {
      await actualizar.mutateAsync({ id: editing.id, body: data });
      toast.success(`${cap(p.entity)} ${f ? "actualizada" : "actualizado"}`);
    } else {
      const r = await crear.mutateAsync(data);
      toast.success(`${cap(p.entity)} ${f ? "creada" : "creado"} correctamente`);
      p.onCreated?.(r);
    }
    setEditing(null);
  };

  const borrar = async () => {
    if (!toDelete) return;
    try {
      await eliminar.mutateAsync(toDelete.id);
      toast.success(`${cap(p.entity)} ${f ? "eliminada" : "eliminado"}`);
      setToDelete(null);
    } catch (e) {
      // 409: el registro tiene datos asociados. Se muestra el mensaje de la API.
      toast.error(mensajeError(e));
      setToDelete(null);
    }
  };

  const menu = (r: Row, big?: boolean) => {
    const edit = puede && (p.canEditRow?.(r) ?? true);
    const del = puede && (p.canDeleteRow?.(r) ?? true);
    const extra = puede ? p.rowActions?.(r) : null;
    if (!p.onView && !edit && !del && !extra) return null;
    return (
      <DropdownMenu>
        <DropdownMenuTrigger className={trigger} aria-label={`Acciones de ${r[p.searchKeys[0] ?? "id"]}`}><MoreHorizontal className={big ? "size-5" : "size-4"} /></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {p.onView && <DropdownMenuItem onClick={() => p.onView!(r)}><Eye className="size-4" /> Ver detalle</DropdownMenuItem>}
          {edit && <DropdownMenuItem onClick={() => setEditing(r)}><Pencil className="size-4" /> Editar</DropdownMenuItem>}
          {extra}
          {del && <>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setToDelete(r)}><Trash2 className="size-4" /> Eliminar</DropdownMenuItem>
          </>}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };

  const vacio = (items?.length ?? 0) === 0;

  return (
    <div>
      <PageHeader title={p.title} description={p.description}
        actions={puede && <Button onClick={nuevo}><Plus className="size-4" /> {f ? "Nueva" : "Nuevo"} {p.entity}</Button>} />
      {p.extra}
      <div className="panel overflow-hidden">
        <div className="flex flex-col gap-2 border-b p-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Buscar…" aria-label="Buscar registros" className="pl-9" />
          </div>
          {p.filterKey && (
            <div className="flex flex-wrap gap-1" role="group" aria-label="Filtros">
              {["Todos", ...(p.filterOptions ?? [])].map((o) => (
                <button key={o} onClick={() => { setFilter(o); setPage(1); }} aria-pressed={filter === o}
                  className={cn("rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:py-2.5 pointer-coarse:px-3 pointer-coarse:text-sm", filter === o ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}>{o}</button>
              ))}
            </div>
          )}
          <span className="text-xs text-muted-foreground sm:ml-auto" aria-live="polite">{lista.isSuccess ? `${rows.length} registros` : ""}</span>
        </div>

        {lista.isPending ? (
          <div className="space-y-2 p-3" role="status" aria-busy="true" aria-label="Cargando registros">
            {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-14 w-full" />)}
          </div>
        ) : lista.isError ? (
          <div role="alert" className="flex flex-col items-center gap-3 px-4 py-14 text-center">
            <TriangleAlert className="size-8 text-destructive" />
            <div>
              <p className="font-medium">No pudimos cargar los datos</p>
              <p className="mt-1 text-sm text-muted-foreground">{mensajeError(lista.error)}</p>
            </div>
            <Button variant="outline" onClick={() => lista.refetch()} disabled={lista.isFetching}>
              {lista.isFetching ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Reintentar
            </Button>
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
                    {showActions && <th scope="col" className="w-12 text-center">Acciones</th>}
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => (
                    <tr key={r.id} className="group border-b last:border-0 hover:bg-muted/40">
                      {p.columns.map((c) => (
                        <td key={c.key} className={cn("px-4 py-3", c.className)}>
                          {c.render ? c.render(r) : c.badge ? <StatusBadge value={r[c.key]} /> : (r[c.key] ?? "—")}
                        </td>
                      ))}
                      {showActions && <td className="px-2 text-center">{menu(r)}</td>}
                    </tr>
                  ))}
                  {!shown.length && (
                    <tr><td colSpan={p.columns.length + (showActions ? 1 : 0)} className="py-16 text-center text-muted-foreground">
                      <Inbox className="mx-auto mb-2 size-8 opacity-40" />
                      {vacio
                        ? (puede ? <>Sin registros aún. <Button variant="link" onClick={nuevo}>Crear {f ? "la primera" : "el primero"}</Button></> : <>Sin registros aún.</>)
                        : <>No hay coincidencias. Probá otros filtros.</>}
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
                    <p className="font-medium line-clamp-2">{p.columns[0]?.render ? p.columns[0].render(r) : r[p.columns[0]?.key ?? "id"]}</p>
                    {p.columns.slice(1, 4).map((c) => (
                      <p key={c.key} className="mt-1 text-xs text-muted-foreground">
                        <span className="font-medium">{c.label}:</span> {c.render ? c.render(r) : c.badge ? <StatusBadge value={r[c.key]} /> : (r[c.key] ?? "—")}
                      </p>
                    ))}
                  </div>
                  {showActions && menu(r, true)}
                </div>
              )) : (
                <div className="flex flex-col items-center justify-center gap-2 py-8 text-center text-muted-foreground">
                  <Inbox className="size-8 opacity-40" />
                  {vacio ? <>
                    <p>Sin registros aún</p>
                    {puede && <Button size="sm" onClick={nuevo}>Crear {f ? "la primera" : "el primero"}</Button>}
                  </> : <>
                    <p>No hay coincidencias</p>
                    <Button size="sm" variant="outline" onClick={() => { setQ(""); setFilter("Todos"); }}>Limpiar filtros</Button>
                  </>}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t px-4 py-2.5 text-xs text-muted-foreground">
              <span>Página {cur} de {pages}</span>
              <div className="flex gap-1">
                <Button variant="outline" size="sm" disabled={cur <= 1} onClick={() => setPage(cur - 1)} aria-label="Página anterior"><ChevronLeft className="size-4" /></Button>
                <Button variant="outline" size="sm" disabled={cur >= pages} onClick={() => setPage(cur + 1)} aria-label="Página siguiente"><ChevronRight className="size-4" /></Button>
              </div>
            </div>
          </>
        )}
      </div>

      <EntityForm open={editing !== null} initial={editing === "new" ? null : editing} fields={p.fields} entity={p.entity} femenino={f}
        onClose={() => setEditing(null)} onSave={guardar} />

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && !eliminar.isPending && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar {este} {p.entity}?</AlertDialogTitle>
            <AlertDialogDescription>Esta acción no se puede deshacer. Se eliminará “{toDelete?.[p.searchKeys[0] ?? "id"]}”.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={eliminar.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" disabled={eliminar.isPending}
              onClick={(e) => { e.preventDefault(); void borrar(); }}>
              {eliminar.isPending && <Loader2 className="size-4 animate-spin" />} Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function EntityForm({ open, initial, fields, entity, femenino, onClose, onSave }: {
  open: boolean; initial: Row | null; fields: Field[]; entity: string; femenino?: boolean | undefined;
  onClose: () => void; onSave: (d: Record<string, unknown>) => Promise<void>;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 sm:max-w-xl">
        {open && <FormBody key={initial?.id ?? "new"} initial={initial} fields={fields} entity={entity} femenino={femenino} onClose={onClose} onSave={onSave} />}
      </DialogContent>
    </Dialog>
  );
}

/** Convierte el texto del formulario al valor que espera la API (vacío = null). */
function aValor(f: Field, raw: string): unknown {
  const v = raw.trim();
  if (f.type === "select") {
    if (v === "") return null;
    const o = (f.options ?? []).map(norm).find((x) => String(x.value) === v);
    return o ? o.value : v;
  }
  if (v === "") return null;
  if (f.type === "number") return Number(v.replace(",", "."));
  return v;
}

function FormBody({ initial, fields, entity, femenino, onClose, onSave }: Omit<Parameters<typeof EntityForm>[0], "open">) {
  const [data, setData] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((f) => {
      const ini = initial?.[f.key];
      const first = f.defecto ?? (f.type === "select" && !f.blank ? norm(f.options?.[0] ?? "").value : "");
      return [f.key, ini === null || ini === undefined ? String(first) : String(ini)];
    })));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Un select sin opción vacía siempre tiene valor: si las opciones llegaron después de abrir el formulario, toma la primera.
  const valor = (f: Field) => {
    const raw = data[f.key] ?? "";
    return f.type === "select" && raw === "" && !f.blank && f.options?.length ? String(norm(f.options[0]!).value) : raw;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pending) return;
    const errs: Record<string, string> = {};
    fields.forEach((f) => {
      if (f.bloqueado?.(initial)) return;
      const v = valor(f).trim();
      if (f.required && !v) errs[f.key] = "Este campo es obligatorio";
      else if (f.type === "email" && v && !/^\S+@\S+\.\S+$/.test(v)) errs[f.key] = "Email inválido";
      else if (f.type === "number" && v && (isNaN(+v.replace(",", ".")) || +v.replace(",", ".") < 0)) errs[f.key] = "Debe ser un número positivo";
      else if (f.type === "number" && v && f.max !== undefined && +v.replace(",", ".") > f.max) errs[f.key] = `No puede ser mayor que ${f.max}`;
      else if (v && f.validate) { const m = f.validate(v); if (m) errs[f.key] = m; }
    });
    setErrors(errs);
    if (Object.keys(errs).length) { toast.error("Revisá los campos marcados"); return; }

    // Alta: solo las claves con valor (la API completa el resto). Edición: solo lo que cambió.
    const body: Record<string, unknown> = {};
    for (const f of fields) {
      if (f.bloqueado?.(initial)) continue;
      const val = aValor(f, valor(f));
      if (initial) {
        if (val !== (initial[f.key] ?? null)) body[f.key] = val;
      } else if (val !== null) body[f.key] = val;
    }
    if (initial && Object.keys(body).length === 0) { toast.info("No hay cambios para guardar"); onClose(); return; }

    setPending(true); setApiError(null);
    try { await onSave(body); }
    catch (err) { setApiError(mensajeError(err)); setPending(false); }
  };

  const errorCount = Object.keys(errors).length;
  const firstErrorKey = Object.keys(errors)[0];
  const firstErrorRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (errorCount > 0) firstErrorRef.current?.focus(); }, [errorCount]);

  const set = (k: string, v: string) => setData((d) => ({ ...d, [k]: v }));

  return (
    <form onSubmit={submit} noValidate aria-busy={pending} className="flex min-h-0 flex-col gap-0">
      <DialogHeader className="border-b px-6 py-4">
        <DialogTitle>{initial ? `Editar ${entity}` : `${femenino ? "Nueva" : "Nuevo"} ${entity}`}</DialogTitle>
        <DialogDescription>Completá los datos. Los campos con * son obligatorios.</DialogDescription>
      </DialogHeader>
      <div className="flex-1 overflow-y-auto">
        <div className="grid gap-4 px-6 py-5 sm:grid-cols-2">
          {fields.map((f) => {
            const bloq = f.bloqueado?.(initial);
            const desc = [errors[f.key] ? `${f.key}-error` : "", f.hint || bloq ? `${f.key}-hint` : ""].filter(Boolean).join(" ") || undefined;
            return (
              <div key={f.key} className={cn("space-y-1.5", (f.full || f.type === "textarea") && "sm:col-span-2")}>
                <Label htmlFor={f.key}>{f.label}{f.required && <span className="text-destructive"> *</span>}</Label>
                {f.type === "select" ? (
                  <select id={f.key} className={cn(sel, "w-full", errors[f.key] && "border-destructive")} value={valor(f)} onChange={(e) => set(f.key, e.target.value)}
                    disabled={!!bloq} aria-invalid={!!errors[f.key]} aria-required={f.required} aria-describedby={desc}>
                    {f.blank && <option value="">{f.blank}</option>}
                    {(f.options ?? []).map(norm).map((o) => <option key={String(o.value)} value={String(o.value)}>{o.label}</option>)}
                  </select>
                ) : f.type === "textarea" ? (
                  <Textarea id={f.key} value={data[f.key]} onChange={(e) => set(f.key, e.target.value)} disabled={!!bloq} aria-invalid={!!errors[f.key]} aria-describedby={desc} />
                ) : (
                  <Input ref={f.key === firstErrorKey ? firstErrorRef : undefined} id={f.key} type={f.type === "number" ? "text" : f.type ?? "text"} inputMode={f.type === "number" ? "decimal" : undefined}
                    value={data[f.key]} onChange={(e) => set(f.key, e.target.value)} disabled={!!bloq} aria-invalid={!!errors[f.key]} aria-required={f.required} aria-describedby={desc}
                    className={cn(errors[f.key] && "border-destructive focus-visible:ring-destructive/30")} />
                )}
                {(f.hint || bloq) && <p id={`${f.key}-hint`} className="text-xs text-muted-foreground">{bloq ?? f.hint}</p>}
                {errors[f.key] && <p id={`${f.key}-error`} className="text-xs text-destructive">{errors[f.key]}</p>}
              </div>
            );
          })}
        </div>
        {apiError && <p role="alert" className="mx-6 mb-5 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{apiError}</p>}
      </div>
      <DialogFooter className="border-t px-6 py-4">
        <Button type="button" variant="outline" onClick={onClose} disabled={pending}>Cancelar</Button>
        <Button type="submit" disabled={pending}>{pending && <Loader2 className="size-4 animate-spin" />} {pending ? "Guardando…" : "Guardar"}</Button>
      </DialogFooter>
    </form>
  );
}
