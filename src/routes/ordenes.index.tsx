import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Panel } from "@/components/app/PageHeader";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/ordenes/")({
  head: () => seo("Órdenes de trabajo", "Órdenes de trabajo en NEXORA."),
  component: () => (
    <div>
      <PageHeader title="Órdenes de trabajo" description="Módulo en construcción con datos de demostración." />
      <Panel><p className="p-8 text-sm text-muted-foreground">Esta sección estará disponible próximamente.</p></Panel>
    </div>
  ),
});
