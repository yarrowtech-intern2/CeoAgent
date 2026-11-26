import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X, Trash2, ArrowUp, Plus } from "lucide-react";
import { useLazyData } from "../useLazyData";
import { fetchJSON, type Schedule, type Department, type Recurrence } from "../api";
import { useRunStream, startAgentRun } from "../useRunStream";
import { ModuleShell, EmptyState, LoadingState, Tag, TableWrap, th, td, trHover } from "../components/ui";
import { useAppData } from "../AppData";
import { occurrencesByDate, describeRecurrence, toDateKey } from "../scheduleOccurrences";

const WEEKDAY_LABELS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const WEEKDAY_FULL = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function DayModal({
  dateKey,
  schedules,
  agentLabel,
  onOpenDetail,
  onClose,
}: {
  dateKey: string;
  schedules: Schedule[];
  agentLabel: (key: string) => string;
  onOpenDetail: (id: string) => void;
  onClose: () => void;
}) {
  const label = new Date(`${dateKey}T00:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  return createPortal(
    <div className="profile-modal-backdrop" onClick={onClose}>
      <div className="calendar-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={label}>
        <button type="button" className="profile-modal-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        <h2 className="calendar-modal-title">{label}</h2>
        <p className="calendar-modal-sub">{schedules.length} automation{schedules.length === 1 ? "" : "s"} today</p>
        <div className="calendar-modal-list">
          {schedules.map((s) => (
            <button type="button" className="calendar-modal-item" key={s.id} onClick={() => onOpenDetail(s.id)}>
              <div>
                <div className="calendar-modal-item-label">{s.label}</div>
                <div className="calendar-modal-item-sub">
                  {agentLabel(s.agentKey)} · {s.time}
                </div>
              </div>
              <Tag accent={s.enabled}>{s.enabled ? "enabled" : "paused"}</Tag>
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function DetailModal({
  schedule,
  agentLabel,
  busy,
  onToggleEnabled,
  onDelete,
  onClose,
}: {
  schedule: Schedule;
  agentLabel: (key: string) => string;
  busy: boolean;
  onToggleEnabled: () => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  return createPortal(
    <div className="profile-modal-backdrop" onClick={onClose}>
      <div className="calendar-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={schedule.label}>
        <button type="button" className="profile-modal-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        <h2 className="calendar-modal-title">{schedule.label}</h2>
        <p className="calendar-modal-sub">{schedule.goal}</p>
        <div className="profile-modal-rows">
          <div className="profile-modal-row">
            <span>Agent</span>
            <span>{agentLabel(schedule.agentKey)}</span>
          </div>
          <div className="profile-modal-row">
            <span>Time</span>
            <span>{schedule.time}</span>
          </div>
          <div className="profile-modal-row">
            <span>Recurrence</span>
            <span>{describeRecurrence(schedule.recurrence)}</span>
          </div>
          <div className="profile-modal-row">
            <span>Status</span>
            <Tag accent={schedule.enabled}>{schedule.enabled ? "enabled" : "paused"}</Tag>
          </div>
        </div>
        <div className="calendar-modal-actions">
          <button type="button" className="profile-popover-item" disabled={busy} onClick={onToggleEnabled}>
            {schedule.enabled ? "Pause" : "Enable"}
          </button>
          <button type="button" className="profile-popover-item danger" disabled={busy} onClick={onDelete}>
            <Trash2 size={16} />
            Delete
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Structured "Add manually" form — posts straight to /api/schedule, no
 * agent run involved. Separate from the prompt bar above, which goes
 * through the Calendar agent instead (see Scheduler's PromptComposer). */
function AddScheduleModal({
  departments,
  onCreated,
  onClose,
}: {
  departments: Department[];
  onCreated: () => void;
  onClose: () => void;
}) {
  const [label, setLabel] = useState("");
  const [goal, setGoal] = useState("");
  const [agentKey, setAgentKey] = useState("ceo");
  const [time, setTime] = useState("09:00");
  const [recType, setRecType] = useState<Recurrence["type"]>("once");
  const [date, setDate] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [weekdays, setWeekdays] = useState<number[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function toggleWeekday(d: number) {
    setWeekdays((w) => (w.includes(d) ? w.filter((x) => x !== d) : [...w, d].sort()));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!label.trim()) return setFormError("Label is required.");
    if (!goal.trim()) return setFormError("Goal is required.");
    let recurrence: Recurrence;
    if (recType === "once") {
      if (!date) return setFormError("Pick a date.");
      recurrence = { type: "once", date };
    } else if (recType === "daily") {
      if (!startDate) return setFormError("Pick a start date.");
      recurrence = { type: "daily", startDate, endDate: endDate || undefined };
    } else {
      if (!startDate) return setFormError("Pick a start date.");
      if (!weekdays.length) return setFormError("Pick at least one weekday.");
      recurrence = { type: "weekly", weekdays, startDate, endDate: endDate || undefined };
    }

    setSubmitting(true);
    try {
      await fetchJSON("/api/schedule", {
        method: "POST",
        body: JSON.stringify({ label: label.trim(), goal: goal.trim(), agentKey, time, recurrence }),
      });
      onCreated();
    } catch (err) {
      setFormError((err as Error).message || "Failed to create automation.");
    } finally {
      setSubmitting(false);
    }
  }

  return createPortal(
    <div className="profile-modal-backdrop" onClick={onClose}>
      <div className="calendar-modal calendar-add-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="New automation">
        <button type="button" className="profile-modal-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        <h2 className="calendar-modal-title">New automation</h2>
        <form className="calendar-form" onSubmit={handleSubmit}>
          <label className="calendar-form-field">
            <span>Label</span>
            <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Weekly content roundup" maxLength={80} />
          </label>
          <label className="calendar-form-field">
            <span>Goal</span>
            <textarea value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="What should the agent do?" rows={2} />
          </label>
          <div className="calendar-form-row">
            <label className="calendar-form-field">
              <span>Agent</span>
              <select value={agentKey} onChange={(e) => setAgentKey(e.target.value)}>
                <option value="ceo">CEO (general)</option>
                {departments.map((d) => (
                  <option value={d.key} key={d.key}>
                    {d.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="calendar-form-field">
              <span>Time</span>
              <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </label>
          </div>
          <label className="calendar-form-field">
            <span>Repeats</span>
            <select value={recType} onChange={(e) => setRecType(e.target.value as Recurrence["type"])}>
              <option value="once">Once</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
          </label>
          {recType === "once" ? (
            <label className="calendar-form-field">
              <span>Date</span>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
          ) : (
            <>
              <div className="calendar-form-row">
                <label className="calendar-form-field">
                  <span>Start date</span>
                  <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                </label>
                <label className="calendar-form-field">
                  <span>End date (optional)</span>
                  <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                </label>
              </div>
              {recType === "weekly" && (
                <div className="calendar-form-field">
                  <span>Weekdays</span>
                  <div className="calendar-weekday-picker">
                    {WEEKDAY_FULL.map((name, i) => (
                      <button
                        type="button"
                        key={name}
                        className={`calendar-weekday-chip${weekdays.includes(i) ? " active" : ""}`}
                        onClick={() => toggleWeekday(i)}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
          {formError && <p className="calendar-form-error">{formError}</p>}
          <div className="calendar-modal-actions">
            <button type="submit" className="profile-popover-item" disabled={submitting}>
              {submitting ? "Creating…" : "Create automation"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

/** Natural-language prompt bar — starts a run with the Calendar agent
 * directly (bypassing the CEO router), since that agent's whole job is
 * turning a request like this into a schedule via its own MCP tools. Polls
 * the run via SSE and reloads the schedule list once it finishes. */
function PromptComposer({ onScheduleCreated }: { onScheduleCreated: () => void }) {
  const [text, setText] = useState("");
  const [runId, setRunId] = useState<string | null>(null);
  const { run } = useRunStream(runId);
  const handledRef = useRef<string | null>(null);

  useEffect(() => {
    if (!run || run.status === "running") return;
    if (handledRef.current === run.id) return;
    handledRef.current = run.id;
    onScheduleCreated();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run?.status, run?.id]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const goal = text.trim();
    if (!goal || runId) return;
    setText("");
    const id = await startAgentRun("calendar", goal);
    setRunId(id);
  }

  const busy = Boolean(runId) && run?.status === "running";
  const finished = Boolean(run) && run?.status !== "running";

  return (
    <div className="calendar-composer">
      <form onSubmit={handleSubmit} className="calendar-composer-form">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Describe a new automation — e.g. “Post a weekly roundup every Friday at 5pm”"
          disabled={busy}
        />
        <button type="submit" disabled={busy || !text.trim()} aria-label="Send">
          <ArrowUp size={18} strokeWidth={2.4} />
        </button>
      </form>
      {busy && <p className="calendar-composer-status">The Calendar agent is setting this up…</p>}
      {finished && (
        <p className={`calendar-composer-status${run?.status === "error" ? " error" : " success"}`}>
          {run?.status === "error" ? run.summary || "Something went wrong." : run?.summary || "Done — check the calendar below."}
        </p>
      )}
    </div>
  );
}

export default function Scheduler() {
  const { departments } = useAppData();
  const { loading, data, error, reload } = useLazyData("scheduler", () => fetchJSON<Schedule[]>("/api/schedule"));
  const today = new Date();
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [dayModalDate, setDayModalDate] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const schedules = data || [];
  const agentDept = (key: string): Department | undefined => departments.find((d) => d.key === key);
  const agentLabel = (key: string) => agentDept(key)?.label || key;
  const dotStyle = (key: string): CSSProperties | undefined => {
    const color = agentDept(key)?.color;
    return color ? ({ "--badge-light": color.light, "--badge-dark": color.dark } as CSSProperties) : undefined;
  };

  const firstWeekday = (month.getDay() + 6) % 7; // Monday-first grid
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const monthLabel = month.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const occurrences = useMemo(() => occurrencesByDate(schedules, month, daysInMonth), [schedules, month, daysInMonth]);
  const isCurrentMonth = month.getFullYear() === today.getFullYear() && month.getMonth() === today.getMonth();

  // This month's next few occurrences, soonest first — the small agenda list
  // beside the grid (today's date, then upcoming ones).
  const upcoming = useMemo(() => {
    const todayKey = toDateKey(today);
    return [...occurrences.entries()]
      .filter(([key]) => !isCurrentMonth || key >= todayKey)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(0, 6);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [occurrences, isCurrentMonth]);

  function moveMonth(offset: number) {
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + offset, 1));
  }
  function goToday() {
    setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
  }

  async function toggleEnabled(s: Schedule) {
    setBusyId(s.id);
    await fetchJSON(`/api/schedule/${s.id}`, { method: "PATCH", body: JSON.stringify({ enabled: !s.enabled }) }).catch(() => null);
    setBusyId(null);
    reload();
  }

  async function removeSchedule(s: Schedule) {
    if (!confirm(`Delete "${s.label}"? This can't be undone.`)) return;
    setBusyId(s.id);
    await fetchJSON(`/api/schedule/${s.id}`, { method: "DELETE" }).catch(() => null);
    setBusyId(null);
    setDetailId(null);
    reload();
  }

  const dayModalSchedules = dayModalDate ? occurrences.get(dayModalDate) || [] : [];
  const detailSchedule = detailId ? schedules.find((s) => s.id === detailId) || null : null;

  return (
    <ModuleShell title="Calendar" sub="Recurring automations for any agent.">
      <div className="calendar-composer-row">
        <PromptComposer onScheduleCreated={reload} />
        <button type="button" className="calendar-manual-btn" onClick={() => setAddOpen(true)}>
          <Plus size={16} strokeWidth={2.4} />
          Add manually
        </button>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <EmptyState message={error} />
      ) : (
        <>
          <div className="calendar-layout">
            <div className="bg-panel shadow-[var(--shadow-float)] rounded-lg p-4 calendar-card">
              <div className="calendar-month-heading">
                <span>{monthLabel}</span>
                {!isCurrentMonth && (
                  <button type="button" className="calendar-today-btn" onClick={goToday}>
                    Today
                  </button>
                )}
                <button type="button" onClick={() => moveMonth(-1)} aria-label="Previous month">
                  <ChevronLeft size={16} strokeWidth={2.2} />
                </button>
                <button type="button" onClick={() => moveMonth(1)} aria-label="Next month">
                  <ChevronRight size={16} strokeWidth={2.2} />
                </button>
              </div>
              <div className="calendar-month-grid">
                {WEEKDAY_LABELS.map((d) => (
                  <span className="calendar-month-weekday" key={d}>
                    {d}
                  </span>
                ))}
                {Array.from({ length: firstWeekday }, (_, i) => (
                  <span key={`b${i}`} />
                ))}
                {Array.from({ length: daysInMonth }, (_, i) => {
                  const day = i + 1;
                  const date = new Date(month.getFullYear(), month.getMonth(), day);
                  const key = toDateKey(date);
                  const matches = occurrences.get(key) || [];
                  const isToday = key === toDateKey(today);
                  return (
                    <button
                      type="button"
                      key={key}
                      className={`calendar-month-day${isToday ? " today" : ""}${matches.length ? " has-events" : ""}`}
                      disabled={!matches.length}
                      onClick={() => setDayModalDate(key)}
                      title={matches.length ? `${matches.length} automation${matches.length === 1 ? "" : "s"}` : undefined}
                    >
                      <span>{day}</span>
                      {matches.length > 0 && (
                        <span className="calendar-month-dots">
                          {matches.slice(0, 3).map((s) => (
                            <span
                              key={s.id}
                              className={`calendar-month-dot${s.enabled ? " icon-badge-colored" : " paused"}`}
                              style={s.enabled ? dotStyle(s.agentKey) : undefined}
                            />
                          ))}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="calendar-month-stats">
                {schedules.length} automation{schedules.length === 1 ? "" : "s"} · {occurrences.size} active day
                {occurrences.size === 1 ? "" : "s"} this month
              </p>
            </div>

            <div className="bg-panel shadow-[var(--shadow-float)] rounded-lg p-4 calendar-agenda">
              <div className="card-title" style={{ marginBottom: 10 }}>
                {isCurrentMonth ? "Coming up" : "This month"}
              </div>
              {upcoming.length ? (
                <div className="calendar-agenda-list">
                  {upcoming.map(([key, matches]) => (
                    <div className="calendar-agenda-day" key={key}>
                      <div className="calendar-agenda-date">
                        {new Date(`${key}T00:00:00`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
                      </div>
                      {matches.map((s) => (
                        <button type="button" className="calendar-agenda-item" key={s.id} onClick={() => setDetailId(s.id)}>
                          <span className={`calendar-month-dot${s.enabled ? " icon-badge-colored" : " paused"}`} style={s.enabled ? dotStyle(s.agentKey) : undefined} />
                          <span className="calendar-agenda-item-label">{s.label}</span>
                          <span className="calendar-agenda-item-time">{s.time}</span>
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="card-empty">Nothing scheduled.</p>
              )}
            </div>
          </div>

          {schedules.length ? (
            <TableWrap>
              <table className="tw-table w-full border-collapse text-[13px]">
                <thead>
                  <tr>
                    <th className={th}>Label</th>
                    <th className={th}>Agent</th>
                    <th className={th}>Time</th>
                    <th className={th}>Recurrence</th>
                    <th className={th}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {schedules.map((s) => (
                    <tr key={s.id} className={`cursor-pointer ${trHover}`} onClick={() => setDetailId(s.id)}>
                      <td className={`${td} font-medium`}>{s.label}</td>
                      <td className={`${td} text-text-muted`}>{agentLabel(s.agentKey)}</td>
                      <td className={td}>{s.time}</td>
                      <td className={`${td} text-text-muted`}>{describeRecurrence(s.recurrence)}</td>
                      <td className={td}>
                        <Tag accent={s.enabled}>{s.enabled ? "enabled" : "paused"}</Tag>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          ) : (
            <EmptyState message="No scheduled automations yet." />
          )}
        </>
      )}

      {dayModalDate && (
        <DayModal
          dateKey={dayModalDate}
          schedules={dayModalSchedules}
          agentLabel={agentLabel}
          onClose={() => setDayModalDate(null)}
          onOpenDetail={(id) => {
            setDayModalDate(null);
            setDetailId(id);
          }}
        />
      )}
      {detailSchedule && (
        <DetailModal
          schedule={detailSchedule}
          agentLabel={agentLabel}
          busy={busyId === detailSchedule.id}
          onToggleEnabled={() => toggleEnabled(detailSchedule)}
          onDelete={() => removeSchedule(detailSchedule)}
          onClose={() => setDetailId(null)}
        />
      )}
      {addOpen && (
        <AddScheduleModal
          departments={departments}
          onClose={() => setAddOpen(false)}
          onCreated={() => {
            setAddOpen(false);
            reload();
          }}
        />
      )}
    </ModuleShell>
  );
}
