import { FolderOpen } from "lucide-react";
import { useLazyData } from "../useLazyData";
import { fetchJSON, type PortfolioProject } from "../api";
import { ModuleShell, EmptyState, LoadingState, CardGrid, ItemCard, IconBadge } from "../components/ui";

export default function Portfolio() {
  const { loading, data, error } = useLazyData("portfolio", () => fetchJSON<PortfolioProject[]>("/api/portfolio/projects"));

  return (
    <ModuleShell title="Portfolio" sub="Projects with durable notes agents read for context.">
      {loading ? (
        <LoadingState />
      ) : error ? (
        <EmptyState message={error} />
      ) : data?.length ? (
        <CardGrid>
          {data.map((p) => (
            <ItemCard key={p.id}>
              <div className="flex items-center gap-3">
                <IconBadge icon={<FolderOpen size={17} strokeWidth={2} />} />
                <div className="text-sm font-semibold">{p.name}</div>
              </div>
            </ItemCard>
          ))}
        </CardGrid>
      ) : (
        <EmptyState message="No portfolio projects yet." />
      )}
    </ModuleShell>
  );
}
