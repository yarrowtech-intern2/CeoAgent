import { Wrench } from "lucide-react";
import { useLazyData } from "../useLazyData";
import { fetchJSON, type ToolEntry } from "../api";
import { ModuleShell, EmptyState, LoadingState, CardGrid, ItemCard, IconBadge } from "../components/ui";

export default function Tools() {
  const { loading, data, error } = useLazyData("tools", () => fetchJSON<ToolEntry[]>("/api/tools"));

  return (
    <ModuleShell title="Tools" sub="What each connected integration can do.">
      {loading ? (
        <LoadingState />
      ) : error ? (
        <EmptyState message={error} />
      ) : data?.length ? (
        <CardGrid>
          {data.map((t) => (
            <ItemCard key={t.key}>
              <div className="flex items-center gap-3">
                <IconBadge icon={<Wrench size={17} strokeWidth={2} />} />
                <div className="text-sm font-semibold flex-1">{t.label || t.key}</div>
              </div>
              <div className="text-[12.5px] text-text-muted">&ldquo;{t.examplePrompt || ""}&rdquo;</div>
            </ItemCard>
          ))}
        </CardGrid>
      ) : (
        <EmptyState message="No tools available." />
      )}
    </ModuleShell>
  );
}
