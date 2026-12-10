import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Panel } from "@/components/app/PageHeader";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/productos")({
  head: () => seo("Productos", "Productos en GESNOVA."),
  component: () => (
    <div>
      <PageHeader title="Productos" description="El stock de productos se gestiona en Inventario." />
      <Panel><p className="p-8 text-sm text-muted-foreground">Esta sección estará disponible próximamente.</p></Panel>
    </div>
  ),
});
