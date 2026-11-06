import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Panel } from "@/components/app/PageHeader";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/ordenes/$id")({
  head: () => seo("Detalle de orden", "Detalle de orden en NEXORA."),
  component: () => (
    <div>
      <PageHeader title="Detalle de orden" description="Módulo en construcción con datos de demostración." />
      <Panel><p className="p-8 text-sm text-muted-foreground">Esta sección estará disponible próximamente.</p></Panel>
    </div>
  ),
});
