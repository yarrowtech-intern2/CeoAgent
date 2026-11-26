import {
  ListChecks,
  Users,
  Code,
  Search,
  TrendingUp,
  Handshake,
  Wallet,
  Target,
  Sparkles,
  Mail,
  Megaphone,
  CalendarDays,
  Brain,
  type LucideIcon,
} from "lucide-react";
import { useAppData } from "../AppData";
import { ModuleShell, EmptyState, Tag, StatusDot, CardGrid, ItemCard, IconBadge } from "../components/ui";

const DEPARTMENT_ICONS: Record<string, LucideIcon> = {
  manager: ListChecks,
  hr: Users,
  developer: Code,
  analysis: Search,
  sales: TrendingUp,
  crm: Handshake,
  finance: Wallet,
  seo: Target,
  aeo: Sparkles,
  emails: Mail,
  pr: Megaphone,
  calendar: CalendarDays,
  memory: Brain,
};

export default function Agents() {
  const { departments, runs } = useAppData();
  const running = new Set(runs.filter((r) => r.status === "running").map((r) => r.agentKey));

  return (
    <ModuleShell title="Agents" sub="Every specialist available to the CEO agent.">
      {departments.length ? (
        <CardGrid>
          {departments.map((d) => {
            const Icon = DEPARTMENT_ICONS[d.key];
            const isLive = running.has(d.key);
            return (
              <ItemCard key={d.key}>
                <div className="flex items-center gap-3">
                  <IconBadge icon={Icon ? <Icon size={18} strokeWidth={2} /> : null} color={d.color} />
                  <div className="text-sm font-semibold flex-1">{d.label}</div>
                  <StatusDot live={isLive} />
                </div>
                <div className="text-[12.5px] text-text-muted">{d.tagline}</div>
                <div className="mt-2 flex gap-1.5 flex-wrap">
                  <Tag accent={isLive}>{isLive ? "active now" : "idle"}</Tag>
                </div>
              </ItemCard>
            );
          })}
        </CardGrid>
      ) : (
        <EmptyState message="No agents configured." />
      )}
    </ModuleShell>
  );
}
