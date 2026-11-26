import type { CSSProperties, ReactNode } from "react";
import { Inbox } from "lucide-react";

export function ModuleShell({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <div className="view-enter">
      <div className="flex items-baseline justify-between gap-3 mb-4.5 flex-wrap">
        <div>
          <h1 className="text-[19px] font-semibold m-0">{title}</h1>
          {sub && <p className="text-[13px] text-text-muted mt-1 mb-0">{sub}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

export function EmptyState({ message, icon }: { message: string; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 py-14 px-5 text-text-faint text-center">
      <span className="opacity-50">{icon || <Inbox />}</span>
      <span>{message}</span>
    </div>
  );
}

export function LoadingState() {
  return <div className="p-10 text-center text-text-faint text-[13px]">Loading…</div>;
}

export function Tag({ children, accent }: { children: ReactNode; accent?: boolean }) {
  return (
    <span
      className={`text-[11px] px-2.5 py-0.5 rounded-full ${accent ? "bg-accent-soft text-accent" : "bg-panel-muted text-text-muted"}`}
    >
      {children}
    </span>
  );
}

/** A small live/idle indicator. Pulses only when both `live` and `pulse`
 * (default true) — reserve the pulse for genuinely transient states (an
 * agent running right now), not a static "configured" dot, where a room
 * full of pulsing dots would just be visual noise. */
export function StatusDot({ live, pulse = true }: { live?: boolean; pulse?: boolean }) {
  return (
    <span className={`inline-block w-2 h-2 rounded-full ${live ? `bg-success${pulse ? " status-dot-live" : ""}` : "bg-text-faint/50"}`} />
  );
}

export function StatTile({ label, value }: { label: string; value: string | number }) {
  return (
    <ItemCard>
      <div className="text-[12.5px] text-text-muted">{label}</div>
      <div className="text-[22px] font-semibold">{value}</div>
    </ItemCard>
  );
}

/** Shared by every card-grid module view (Agents, Playbook, Accounts, …) —
 * sizes to content and wraps into columns on wider screens instead of one
 * full-width card per row. */
export function CardGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">{children}</div>;
}

export function ItemCard({ children }: { children: ReactNode }) {
  return (
    <div className="group bg-panel shadow-[var(--shadow-float)] rounded-md p-4 flex flex-col gap-1.5 transition-[box-shadow,transform] duration-200 hover:shadow-[var(--shadow-md)] hover:-translate-y-0.5">
      {children}
    </div>
  );
}

/** A colored icon badge — e.g. each agent department's real accent color
 * (light/dark variants swapped the same way the rest of the theme is), or a
 * neutral panel-muted badge when no color is given. */
export function IconBadge({
  icon,
  color,
}: {
  icon: ReactNode;
  color?: { light: string; dark: string };
}) {
  const style = color ? ({ "--badge-light": color.light, "--badge-dark": color.dark } as CSSProperties) : undefined;
  return (
    <span
      className={`inline-flex items-center justify-center w-9 h-9 rounded-full shrink-0 text-white ${color ? "icon-badge-colored" : "bg-panel-muted text-text-muted"}`}
      style={style}
    >
      {icon}
    </span>
  );
}

export function TableWrap({ children }: { children: ReactNode }) {
  return <div className="overflow-x-auto bg-panel shadow-[var(--shadow-float)] rounded-md">{children}</div>;
}

export const th = "px-3.5 py-2.5 text-left border-b border-border whitespace-nowrap text-text-faint font-semibold text-[11px] uppercase tracking-wide";
export const td = "px-3.5 py-2.5 text-left border-b border-border whitespace-nowrap";
export const trHover = "transition-colors duration-150 hover:bg-panel-muted";
