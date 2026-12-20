import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowRight,
  CalendarPlus,
  Check,
  Flag,
  Pencil,
  Plus,
  Sparkles,
} from "lucide-react";

import { accent } from "../lib/accents";
import { formatMoney } from "../lib/format";
import {
  MONTHS,
  addDays,
  dayNumber,
  formatDateLong,
  formatDateMedium,
  formatTimeRange,
  fromKey,
  occurrencesInRange,
  pad2,
  relativeDay,
  todayKey,
} from "../lib/dates";
import type { AppState, CalendarEvent, Task, View } from "../types";
import {
  DoodleNote,
  EmptySketch,
  PencilGlyph,
  Squiggle,
} from "./PencilDoodles";

interface DeskViewProps {
  state: AppState;
  activeSheetId: string;
  onNavigate: (view: View) => void;
  onQuickAddToday: (title: string) => void;
  onToggleTask: (taskId: string) => void;
  onOpenTask: (task: Task) => void;
  onOpenCalendarDate: (dateKey: string) => void;
  onNewEvent: () => void;
  onOpenLedger: () => void;
}

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 } as const;

const PENCIL_TIPS = [
  "Break big tasks into tiny doodles. Tiny doodles count.",
  "A messy first draft beats a spotless blank page.",
  "Two-minute job? Do it now, before it multiplies.",
  "Sharpen the pencil, not your standards. Done is lovely.",
  "One thing at a time is still a speedrun compared to zero.",
  "If it's not on paper, it's just vibes. Write it down.",
];

function dueLabel(dueDate: string, today: string): string {
  const diff = Math.round(
    (fromKey(dueDate).getTime() - fromKey(today).getTime()) / 86_400_000,
  );
  if (diff === 0) return "Today";
  if (diff === -1) return "Yesterday";
  if (diff < -1) return `${Math.abs(diff)} days overdue`;
  if (diff === 1) return "Tomorrow";
  return formatDateMedium(dueDate);
}

function greetingFor(hour: number): string {
  if (hour < 5) return "Up late";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  if (hour < 22) return "Good evening";
  return "Up late";
}

function prettyName(raw: string): string {
  const name = raw.trim() || "friend";
  if (name.toLowerCase() === "friend") return "friend";
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export default function DeskView({
  state,
  activeSheetId,
  onNavigate,
  onQuickAddToday,
  onToggleTask,
  onOpenTask,
  onOpenCalendarDate,
  onNewEvent,
  onOpenLedger,
}: DeskViewProps) {
  const [quickTitle, setQuickTitle] = useState("");
  const now = new Date();
  const today = todayKey(now);
  const nowTime = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
  const activeSheet =
    state.sheets.find((sheet) => sheet.id === activeSheetId) ??
    state.sheets[0] ??
    null;
  const currency = activeSheet?.currency || "USD";

  const listById = useMemo(
    () => new Map(state.lists.map((list) => [list.id, list])),
    [state.lists],
  );

  const completedToday = state.tasks.filter(
    (task) =>
      task.done &&
      task.completedAt &&
      todayKey(new Date(task.completedAt)) === today,
  ).length;

  const outstandingToday = state.tasks.filter(
    (task) => !task.done && task.dueDate && task.dueDate <= today,
  ).length;

  const focusTasks = state.tasks
    .filter(
      (task) =>
        (task.dueDate && task.dueDate <= today) ||
        (task.done &&
          task.completedAt &&
          todayKey(new Date(task.completedAt)) === today),
    )
    .sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      const priority = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
      if (priority !== 0) return priority;
      return (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999");
    });
  const visibleFocusTasks = focusTasks.slice(0, 5);

  const upcoming: { event: CalendarEvent; date: string }[] = [];
  const horizonEnd = addDays(today, 367);
  for (const event of state.events) {
    let added = 0;
    for (const date of occurrencesInRange(event, today, horizonEnd)) {
      if (date === today && event.startTime < nowTime) continue;
      upcoming.push({ event, date });
      added += 1;
      if (added >= 3) break;
    }
  }
  upcoming.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      a.event.startTime.localeCompare(b.event.startTime) ||
      a.event.createdAt.localeCompare(b.event.createdAt),
  );
  const nextEvent = upcoming[0];

  const monthPrefix = today.slice(0, 7);
  const monthEntries = activeSheet
    ? state.entries.filter(
        (entry) =>
          entry.sheetId === activeSheet.id && entry.date.startsWith(monthPrefix),
      )
    : [];
  const income = monthEntries
    .filter((entry) => entry.kind === "income")
    .reduce((total, entry) => total + entry.amount, 0);
  const expense = monthEntries
    .filter((entry) => entry.kind === "expense")
    .reduce((total, entry) => total + entry.amount, 0);
  const net = income - expense;
  const maxFlow = Math.max(income, expense, 1);
  const monthLabel = MONTHS[now.getMonth()];
  const tip = PENCIL_TIPS[now.getDate() % PENCIL_TIPS.length];

  function submitQuickAdd(event: FormEvent) {
    event.preventDefault();
    const title = quickTitle.trim();
    if (!title) return;
    onQuickAddToday(title);
    setQuickTitle("");
  }

  function openEventInCalendar(date: string) {
    onOpenCalendarDate(date);
  }

  return (
    <section className="view desk-view">
      <header className="view-head desk-head">
        <div className="view-head-copy">
          <div className="eyebrow">{formatDateLong(today)}</div>
          <h1 className="view-title">
            {greetingFor(now.getHours())},{" "}
            {prettyName(state.settings.displayName)}.
            <Squiggle className="title-squiggle" />
          </h1>
          <p className="view-sub">
            Here's the mess on your desk today — in a good way.
          </p>
        </div>
        <div className="desk-head-actions">
          <DoodleNote className="header-note" />
          <button type="button" className="btn btn-primary" onClick={onNewEvent}>
            <CalendarPlus size={18} strokeWidth={2.4} />
            Plan something
          </button>
        </div>
      </header>

      <div className="stat-grid">
        <div className="stat-card stat-wins">
          <div className="stat-label">Tiny wins today</div>
          <div className="stat-wins-row">
            <span className="stat-number">{completedToday}</span>
            <span className="stat-scribble">scribbled off!</span>
          </div>
          <div className="stat-sub">
            {outstandingToday === 0
              ? "Nothing left due today. Look at you go."
              : `${outstandingToday} still on today's desk`}
          </div>
          <Sparkles className="stat-doodle" size={26} aria-hidden="true" />
        </div>

        <button
          type="button"
          className="stat-card stat-next is-clickable"
          onClick={() =>
            nextEvent
              ? openEventInCalendar(nextEvent.date)
              : onOpenCalendarDate(today)
          }
        >
          <div className="stat-label">Next up</div>
          {nextEvent ? (
            <>
              <div className="stat-next-title">
                <span
                  className={`event-dot accent-${accent(nextEvent.event.color)}`}
                  aria-hidden="true"
                />
                {nextEvent.event.title}
              </div>
              <div className="stat-sub">
                {relativeDay(nextEvent.date, today)} ·{" "}
                {formatTimeRange(
                  nextEvent.event.startTime,
                  nextEvent.event.endTime,
                )}
              </div>
            </>
          ) : (
            <>
              <div className="stat-next-title">All clear</div>
              <div className="stat-sub">Pencil something in?</div>
            </>
          )}
          <ArrowRight className="stat-arrow" size={17} aria-hidden="true" />
        </button>

        <button
          type="button"
          className="stat-card stat-money is-clickable"
          onClick={onOpenLedger}
        >
          <div className="stat-label">This month's net</div>
          <div className={`stat-money-value${net < 0 ? " is-negative" : ""}`}>
            {formatMoney(net, currency, { decimals: "auto", signed: true })}
          </div>
          <div className="stat-sub">
            in {formatMoney(income, currency, { decimals: "auto" })} · out{" "}
            {formatMoney(expense, currency, { decimals: "auto" })}
          </div>
          <ArrowRight className="stat-arrow" size={17} aria-hidden="true" />
        </button>
      </div>

      <div className="desk-grid">
        <div className="desk-main-col">
          <section className="card hit-list-card">
            <div className="card-head">
              <div>
                <div className="eyebrow">Today's hit list</div>
                <h2 className="card-title">Small things, big momentum.</h2>
              </div>
              <button
                type="button"
                className="text-link"
                onClick={() => onNavigate("lists")}
              >
                All lists <ArrowRight size={15} />
              </button>
            </div>

            <form className="quick-add" onSubmit={submitQuickAdd}>
              <span className="quick-add-icon" aria-hidden="true">
                <Plus size={18} strokeWidth={2.6} />
              </span>
              <input
                className="quick-add-input"
                value={quickTitle}
                onChange={(event) => setQuickTitle(event.target.value)}
                placeholder="Add a quick task for today…"
                aria-label="Add a quick task for today"
                maxLength={140}
              />
              <span className="quick-add-chip">Due today</span>
              <button
                type="submit"
                className="btn btn-small btn-primary"
                disabled={!quickTitle.trim()}
              >
                Add
              </button>
            </form>

            {visibleFocusTasks.length > 0 ? (
              <div className="desk-task-list">
                {visibleFocusTasks.map((task) => {
                  const list = listById.get(task.listId);
                  const overdue =
                    !task.done && task.dueDate && task.dueDate < today;
                  return (
                    <div
                      key={task.id}
                      className={`desk-task${task.done ? " is-done" : ""}`}
                    >
                      <button
                        type="button"
                        className={`checkbox${task.done ? " is-checked" : ""}`}
                        onClick={() => onToggleTask(task.id)}
                        aria-pressed={task.done}
                        aria-label={
                          task.done
                            ? `Mark "${task.title}" as not done`
                            : `Mark "${task.title}" as done`
                        }
                      >
                        <Check size={14} strokeWidth={3.4} />
                      </button>
                      <button
                        type="button"
                        className="desk-task-copy"
                        onClick={() => onOpenTask(task)}
                        title="Open task"
                      >
                        <span className="desk-task-title">{task.title}</span>
                        <span className="desk-task-meta">
                          {list ? (
                            <span className="list-chip">
                              <span aria-hidden="true">{list.emoji}</span>
                              {list.name}
                            </span>
                          ) : null}
                          {task.dueDate ? (
                            <span
                              className={`due-chip${overdue ? " is-overdue" : ""}`}
                            >
                              {dueLabel(task.dueDate, today)}
                            </span>
                          ) : null}
                          {task.priority === "high" && !task.done ? (
                            <span className="priority-chip priority-high">
                              <Flag size={11} strokeWidth={2.6} /> High
                            </span>
                          ) : null}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="icon-btn desk-task-edit"
                        onClick={() => onOpenTask(task)}
                        aria-label={`Edit "${task.title}"`}
                        title="Edit task"
                      >
                        <Pencil size={15} />
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state empty-state-compact">
                <EmptySketch className="empty-sketch" />
                <h3 className="empty-title">Nothing due today. Suspicious.</h3>
                <p className="empty-copy">
                  Add a tiny task above, or go outside and touch some stationery.
                </p>
              </div>
            )}

            {focusTasks.length > visibleFocusTasks.length ? (
              <button
                type="button"
                className="text-link hit-list-more"
                onClick={() => onNavigate("lists")}
              >
                +{focusTasks.length - visibleFocusTasks.length} more waiting in
                your lists <ArrowRight size={15} />
              </button>
            ) : null}
          </section>
        </div>

        <div className="desk-side-col">
          <section className="card upnext-card">
            <div className="card-head">
              <div>
                <div className="eyebrow">On the horizon</div>
                <h2 className="card-title">Up next</h2>
              </div>
              <button
                type="button"
                className="text-link"
                onClick={() => onNavigate("calendar")}
              >
                Calendar <ArrowRight size={15} />
              </button>
            </div>

            {upcoming.length > 0 ? (
              <div className="upnext-list">
                {upcoming.slice(0, 3).map((occurrence) => {
                  const event = occurrence.event;
                  const date = fromKey(occurrence.date);
                  return (
                    <button
                      key={`${event.id}@${occurrence.date}`}
                      type="button"
                      className={`upnext-row accent-${accent(event.color)}`}
                      onClick={() => openEventInCalendar(occurrence.date)}
                      title="Show in calendar"
                    >
                      <span className="date-tile" aria-hidden="true">
                        <span>{MONTHS[date.getMonth()].slice(0, 3)}</span>
                        <strong>{dayNumber(occurrence.date)}</strong>
                      </span>
                      <span className="upnext-copy">
                        <span className="upnext-title">{event.title}</span>
                        <span className="upnext-meta">
                          {relativeDay(occurrence.date, today)} ·{" "}
                          {formatTimeRange(event.startTime, event.endTime)}
                        </span>
                      </span>
                      {event.reminderMinutes !== null ? (
                        <span
                          className="upnext-bell"
                          title="Reminder is set"
                          aria-label="Reminder is set"
                        >
                          🔔
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="mini-empty">
                <PencilGlyph className="mini-empty-pencil" />
                <div>
                  <strong>Nothing on the horizon</strong>
                  <p>Your calendar is a blank page. Pencil something in?</p>
                </div>
              </div>
            )}
          </section>

          <section className="card pennies-card">
            <div className="card-head">
              <div>
                <div className="eyebrow">
                  {monthLabel} money{activeSheet ? ` · ${activeSheet.name}` : ""}
                </div>
                <h2 className="card-title">Pennies at a glance</h2>
              </div>
              <button type="button" className="text-link" onClick={onOpenLedger}>
                Ledger <ArrowRight size={15} />
              </button>
            </div>

            <div className={`pennies-net${net < 0 ? " is-negative" : ""}`}>
              <span className="pennies-net-label">Left over</span>
              <strong>
                {formatMoney(net, currency, { decimals: "auto", signed: true })}
              </strong>
            </div>

            <div className="flow-row flow-in">
              <div className="flow-top">
                <span>Money in</span>
                <span>{formatMoney(income, currency, { decimals: "auto" })}</span>
              </div>
              <div className="flow-track">
                <span
                  className="flow-fill"
                  style={{ width: `${Math.max(income > 0 ? 4 : 0, (income / maxFlow) * 100)}%` }}
                />
              </div>
            </div>
            <div className="flow-row flow-out">
              <div className="flow-top">
                <span>Money out</span>
                <span>{formatMoney(expense, currency, { decimals: "auto" })}</span>
              </div>
              <div className="flow-track">
                <span
                  className="flow-fill"
                  style={{ width: `${Math.max(expense > 0 ? 4 : 0, (expense / maxFlow) * 100)}%` }}
                />
              </div>
            </div>
          </section>

          <aside className="tip-card">
            <div className="tip-label">
              <Sparkles size={14} strokeWidth={2.4} /> Pencil tip
            </div>
            <p>{tip}</p>
          </aside>
        </div>
      </div>
    </section>
  );
}
