import type { ConsultancyBootstrapData } from "@devashish/shared";
import { fetchConsultancyBootstrap } from "@/api";
import { CardSkeletonGrid, PageHeader } from "@/components/ui";
import { useAsyncData } from "@/lib/api";
import { BusinessNavigatorWidget } from "../../public/BusinessNavigatorWidget";

export function StudentRoadmapPage() {
  const { data: bootstrap, loading } = useAsyncData<ConsultancyBootstrapData>(
    () => fetchConsultancyBootstrap(),
    [],
  );

  if (loading) {
    return <CardSkeletonGrid count={2} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer Workspace"
        title="My Business Roadmap"
        tone="indigo"
      />
      <BusinessNavigatorWidget
        categories={bootstrap?.categories ?? []}
        initialSelectedIds={[]}
      />
    </div>
  );
}
