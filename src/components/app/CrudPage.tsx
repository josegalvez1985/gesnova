import { useMemo, useState, type ReactNode } from "react";
import { Plus, Search, Pencil, Trash2, Eye, ChevronLeft, ChevronRight, MoreHorizontal, Inbox } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { PageHeader } from "./PageHeader";
import { StatusBadge } from "./StatusBadge";
import { useCollection, type Row } from "@/lib/store";
import { cn } from "@/lib/utils";

export type Field = {
  key: string; label: string; type?: "text" | "number" | "email" | "date" | "select" | "textarea";
  options?: string[]; required?: boolean; full?: boolean;
};
export type Column = { key: string; label: string; render?: (r: Row) => ReactNode; badge?: boolean; className?: string };

type Props = {
  storeKey: string; seed: Row[]; title: string; description: string; entity: string;
  columns: Column[]; fields: Field[]; searchKeys: string[];
  filterKey?: string; filterOptions?: string[];
  onView?: (r: Row) => void; initialQuery?: string; extra?: ReactNode; pageSize?: number;
  derive?: (r: Row) => Row;
};

const sel = "h-9 rounded-md border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 pointer-coarse:min-h-11 pointer-coarse:text-base";

export function CrudPage(p: Props) {
  const { items, add, update, remove } = useCollection(p.storeKey, p.seed);
  const [q, setQ] = useState(p.initialQuery ?? "");
  const [filter, setFilter] = useState("Todos");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Row | null | "new">(null);
  const [toDelete, setToDelete] = useState<Row | null>(null);
  const size = p.pageSize ?? 8;

  const rows = useMemo(() => {
    const t = q.toLowerCase();
    return items.map((r) => (p.derive ? p.derive(r) : r)).filter((r) =>
      (!t || p.searchKeys.some((k) => String(r[k] ?? "").toLowerCase().includes(t))) &&
      (filter === "Todos" || !p.filterKey || r[p.filterKey] === filter));
  }, [items, q, filter]); // eslint-disable-line react-hooks/exhaustive-deps
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const cur = Math.min(page, pages);
  const shown = rows.slice((cur - 1) * size, cur * size);

  return (
    <div>
      <PageHeader title={p.title} description={p.description}
        actions={<Button onClick={() => setEditing("new")}><Plus className="size-4" /> Nuevo {p.entity}</Button>} />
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
                  className={cn("rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors pointer-coarse:py-2.5 pointer-coarse:px-3 pointer-coarse:text-sm", filter === o ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}>{o}</button>
              ))}
            </div>
          )}
          <span className="text-xs text-muted-foreground sm:ml-auto" aria-live="polite">{rows.length} registros</span>
        </div>

        {/* Vista de escritorio: tabla */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm" role="grid">
            <caption className="sr-only">Lista de {p.title}</caption>
            <thead>
              <tr className="border-b bg-muted/50 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                {p.columns.map((c) => <th key={c.key} className="whitespace-nowrap px-4 py-2.5 font-semibold">{c.label}</th>)}
                <th className="w-12 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} className="group border-b last:border-0 hover:bg-muted/40">
                  {p.columns.map((c) => (
                    <td key={c.key} className={cn("px-4 py-3", c.className)}>
                      {c.render ? c.render(r) : c.badge ? <StatusBadge value={r[c.key]} /> : r[c.key]}
                    </td>
                  ))}
                  <td className="px-2 text-center">
                    <DropdownMenu>
                      <DropdownMenuTrigger className="rounded-md p-1.5 text-muted-foreground hover:bg-muted" aria-label={`Acciones de ${r[p.searchKeys[0]]}`}><MoreHorizontal className="size-4" /></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {p.onView && <DropdownMenuItem onClick={() => p.onView!(r)}><Eye className="size-4" /> Ver detalle</DropdownMenuItem>}
                        <DropdownMenuItem onClick={() => setEditing(r)}><Pencil className="size-4" /> Editar</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setToDelete(r)}><Trash2 className="size-4" /> Eliminar</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
              {!shown.length && (
                <tr><td colSpan={p.columns.length + 1} className="py-16 text-center text-muted-foreground">
                  <Inbox className="mx-auto mb-2 size-8 opacity-40" />
                  {items.length === 0 ? <>Sin registros aún. <Button variant="link" onClick={() => setEditing("new")}>Crear el primero</Button></> : <>No hay coincidencias. Probá otros filtros</>}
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
                <p className="font-medium line-clamp-2">{r[p.columns[0]?.key!]}</p>
                {p.columns.slice(1, 3).map((c) => (
                  <p key={c.key} className="mt-1 text-xs text-muted-foreground">
                    <span className="font-medium">{c.label}:</span> {c.badge ? <StatusBadge value={r[c.key]} /> : r[c.key]}
                  </p>
                ))}
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger className="rounded-md p-2 text-muted-foreground hover:bg-muted" aria-label={`Acciones de ${r[p.searchKeys[0]]}`}><MoreHorizontal className="size-5" /></DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {p.onView && <DropdownMenuItem onClick={() => p.onView!(r)}><Eye className="size-4" /> Ver detalle</DropdownMenuItem>}
                  <DropdownMenuItem onClick={() => setEditing(r)}><Pencil className="size-4" /> Editar</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setToDelete(r)}><Trash2 className="size-4" /> Eliminar</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )) : (
            <div className="flex flex-col items-center justify-center gap-2 py-8 text-center text-muted-foreground">
              <Inbox className="size-8 opacity-40" />
              {items.length === 0 ? <>
                <p>Sin registros aún</p>
                <Button size="sm" onClick={() => setEditing("new")}>Crear el primero</Button>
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
      </div>

      <EntityForm open={editing !== null} initial={editing === "new" ? null : editing} fields={p.fields} entity={p.entity}
        onClose={() => setEditing(null)}
        onSave={(data) => {
          if (editing && editing !== "new") { update(editing.id, data); toast.success(`${cap(p.entity)} actualizado`); }
          else { add(data); toast.success(`${cap(p.entity)} creado correctamente`); }
          setEditing(null);
        }} />

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar este {p.entity}?</AlertDialogTitle>
            <AlertDialogDescription>Esta acción no se puede deshacer. Se eliminará “{toDelete?.[p.searchKeys[0]!]}”.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { remove(toDelete!.id); toast.success(`${cap(p.entity)} eliminado`); setToDelete(null); }}>Eliminar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function EntityForm({ open, initial, fields, entity, onClose, onSave }: {
  open: boolean; initial: Row | null; fields: Field[]; entity: string; onClose: () => void; onSave: (d: Record<string, any>) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 sm:max-w-xl">
        {open && <FormBody key={initial?.id ?? "new"} initial={initial} fields={fields} entity={entity} onClose={onClose} onSave={onSave} />}
      </DialogContent>
    </Dialog>
  );
}

function FormBody({ initial, fields, entity, onClose, onSave }: Omit<Parameters<typeof EntityForm>[0], "open">) {
  const [data, setData] = useState<Record<string, any>>(() =>
    Object.fromEntries(fields.map((f) => [f.key, initial?.[f.key] ?? (f.type === "select" ? f.options?.[0] : "")])));
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    fields.forEach((f) => {
      const v = String(data[f.key] ?? "").trim();
      if (f.required && !v) errs[f.key] = "Este campo es obligatorio";
      else if (f.type === "email" && v && !/^\S+@\S+\.\S+$/.test(v)) errs[f.key] = "Email inválido";
      else if (f.type === "number" && v && (isNaN(+v) || +v < 0)) errs[f.key] = "Debe ser un número positivo";
    });
    setErrors(errs);
    if (Object.keys(errs).length) { toast.error("Revisá los campos marcados"); return; }
    onSave(Object.fromEntries(fields.map((f) => [f.key, f.type === "number" ? Number(data[f.key]) : data[f.key]])));
  };

  const errorCount = Object.keys(errors).length;
  const firstErrorKey = Object.keys(errors)[0];
  const firstErrorRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (errorCount > 0 && firstErrorRef.current) {
      firstErrorRef.current.focus();
    }
  }, [errorCount]);

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-0">
      <DialogHeader className="border-b px-6 py-4">
        <DialogTitle>{initial ? `Editar ${entity}` : `Nuevo ${entity}`}</DialogTitle>
        <DialogDescription>Completá los datos. Los campos con * son obligatorios.</DialogDescription>
      </DialogHeader>
      <div className="flex-1 overflow-y-auto">
        <div className="grid gap-4 px-6 py-5 sm:grid-cols-2">
          {fields.map((f) => (
            <div key={f.key} className={cn("space-y-1.5", (f.full || f.type === "textarea") && "sm:col-span-2")}>
              <Label htmlFor={f.key}>{f.label}{f.required && <span className="text-destructive"> *</span>}</Label>
              {f.type === "select" ? (
                <select id={f.key} className={cn(sel, "w-full", errors[f.key] && "border-destructive")} value={data[f.key]} onChange={(e) => setData({ ...data, [f.key]: e.target.value })} aria-invalid={!!errors[f.key]} aria-required={f.required}>
                  {f.options!.map((o) => <option key={o}>{o}</option>)}
                </select>
              ) : f.type === "textarea" ? (
                <Textarea id={f.key} value={data[f.key]} onChange={(e) => setData({ ...data, [f.key]: e.target.value })} aria-invalid={!!errors[f.key]} aria-describedby={errors[f.key] ? `${f.key}-error` : undefined} />
              ) : (
                <Input ref={f.key === firstErrorKey ? firstErrorRef : undefined} id={f.key} type={f.type === "number" ? "text" : f.type ?? "text"} inputMode={f.type === "number" ? "decimal" : undefined}
                  value={data[f.key]} onChange={(e) => setData({ ...data, [f.key]: e.target.value })} aria-invalid={!!errors[f.key]} aria-describedby={errors[f.key] ? `${f.key}-error` : undefined}
                  className={cn(errors[f.key] && "border-destructive focus-visible:ring-destructive/30")} />
              )}
              {errors[f.key] && <p id={`${f.key}-error`} className="text-xs text-destructive">{errors[f.key]}</p>}
            </div>
          ))}
        </div>
      </div>
      <DialogFooter className="border-t px-6 py-4">
        <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
        <Button type="submit">Guardar</Button>
      </DialogFooter>
    </form>
  );
}
