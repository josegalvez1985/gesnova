import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, Panel } from "@/components/app/PageHeader";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/productos")({
  head: () => seo("Productos", "Productos en GESNOVA."),
  component: () => (
    <div>
      <PageHeader title="Productos" description="Esta sección todavía está en construcción." />
      <Panel>
        <p className="p-8 text-sm text-muted-foreground">
          Mientras tanto, cargá y editá tus productos y su stock desde <Link to="/inventario" className="font-medium text-primary underline-offset-2 hover:underline">Inventario</Link>.
        </p>
      </Panel>
    </div>
  ),
});
