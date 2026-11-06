import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Panel } from "@/components/app/PageHeader";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/mantenimiento")({
  head: () => seo("Mantenimiento", "Mantenimiento en NEXORA."),
  component: () => (
    <div>
      <PageHeader title="Mantenimiento" description="Módulo en construcción con datos de demostración." />
      <Panel><p className="p-8 text-sm text-muted-foreground">Esta sección estará disponible próximamente.</p></Panel>
    </div>
  ),
});
