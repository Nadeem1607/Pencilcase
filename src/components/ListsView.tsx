import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  CalendarDays,
  Check,
  Flag,
  Pencil,
  Plus,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";

import { accent } from "../lib/accents";
import { formatDateMedium, formatTime, relativeDay, todayKey } from "../lib/dates";
import type { Priority, Task, TodoList, View } from "../types";
import { EmptySketch, Squiggle } from "./PencilDoodles";

interface ListsViewProps {
  lists: TodoList[];
  tasks: Task[];
  selectedListId: string;
  onSelectList: (listId: string) => void;
  onAddList: () => void;
  onEditList: (list: TodoList) => void;
  onDeleteList: (list: TodoList) => void;
  onQuickAddTask: (
    listId: string,
    title: string,
    dueDate: string | null,
    priority: Priority,
  ) => void;
  onToggleTask: (taskId: string) => void;
  onOpenTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
  onNewTaskDetails: (listId: string) => void;
  onNavigate: (view: View) => void;
}

type Filter = "all" | "active" | "done";

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 } as const;

const PRIORITY_LABEL: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

function dueLabel(dueDate: string, today: string): string {
  const overdue = dueDate < today;
  if (overdue) {
    const relative = relativeDay(dueDate, today);
    return `Overdue · ${relative === "Yesterday" ? "yesterday" : formatDateMedium(dueDate)}`;
  }
  return relativeDay(dueDate, today);
}

export default function ListsView({
  lists,
  tasks,
  selectedListId,
  onSelectList,
  onAddList,
  onEditList,
  onDeleteList,
  onQuickAddTask,
  onToggleTask,
  onOpenTask,
  onDeleteTask,
  onNewTaskDetails,
  onNavigate,
}: ListsViewProps) {
  const selectedList =
    lists.find((list) => list.id === selectedListId) ?? lists[0] ?? null;
  const today = todayKey();

  const [filter, setFilter] = useState<Filter>("all");
  const [newTitle, setNewTitle] = useState("");
  const [newDue, setNewDue] = useState("");
  const [newPriority, setNewPriority] = useState<Priority>("medium");
  const addInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setFilter("all");
    setNewTitle("");
    setNewDue("");
    setNewPriority("medium");
  }, [selectedList?.id]);

  const listTasks = useMemo(
    () => (selectedList ? tasks.filter((task) => task.listId === selectedList.id) : []),
    [tasks, selectedList],
  );

  const doneCount = listTasks.filter((task) => task.done).length;
  const activeCount = listTasks.length - doneCount;
  const percent = listTasks.length
    ? Math.round((doneCount / listTasks.length) * 100)
    : 0;

  const sorted = useMemo(() => {
    return [...listTasks].sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      if (!a.done) {
        const dueA = a.dueDate ?? "9999-99-99";
        const dueB = b.dueDate ?? "9999-99-99";
        if (dueA !== dueB) return dueA.localeCompare(dueB);
        const priority = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
        if (priority !== 0) return priority;
        return a.createdAt.localeCompare(b.createdAt);
      }
      return (b.completedAt ?? b.createdAt).localeCompare(
        a.completedAt ?? a.createdAt,
      );
    });
  }, [listTasks]);

  const visibleTasks = sorted.filter((task) =>
    filter === "all" ? true : filter === "active" ? !task.done : task.done,
  );

  function handleQuickAdd(event: FormEvent) {
    event.preventDefault();
    if (!selectedList) return;
    const title = newTitle.trim();
    if (!title) return;
    onQuickAddTask(selectedList.id, title, newDue || null, newPriority);
    setNewTitle("");
    setNewDue("");
    setNewPriority("medium");
    addInputRef.current?.focus();
  }

  const filterOptions: { id: Filter; label: string; count: number }[] = [
    { id: "all", label: "All", count: listTasks.length },
    { id: "active", label: "To-do", count: activeCount },
    { id: "done", label: "Done", count: doneCount },
  ];

  return (
    <section className="view lists-view">
      <header className="view-head">
        <div className="view-head-copy">
          <div className="eyebrow">To-do lists</div>
          <h1
            className={`view-title${selectedList ? ` accent-${accent(selectedList.color)}` : ""}`}
          >
            {selectedList ? (
              <>
                <span className="title-emoji" aria-hidden="true">
                  {selectedList.emoji}
                </span>
                <span className="title-text">{selectedList.name}</span>
              </>
            ) : (
              <span className="title-text">Your lists, your rules.</span>
            )}
            <Squiggle className="title-squiggle" />
          </h1>
          <p className="view-sub">
            {selectedList
              ? listTasks.length > 0
                ? `${doneCount} of ${listTasks.length} scribbled off. No pressure, just pencils.`
                : "A blank page. The best kind of beginning."
              : "Group tasks however your brain likes — one list per project, mood, or wild idea."}
          </p>
        </div>
        <div className="view-actions">
          {selectedList ? (
            <>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => onEditList(selectedList)}
                title="Rename or restyle this list"
              >
                <Pencil size={16} /> Edit list
              </button>
              <button
                type="button"
                className="icon-btn btn-danger-icon"
                onClick={() => onDeleteList(selectedList)}
                aria-label={`Delete list "${selectedList.name}"`}
                title="Delete list"
              >
                <Trash2 size={17} />
              </button>
            </>
          ) : null}
          <button type="button" className="btn btn-primary" onClick={onAddList}>
            <Plus size={18} strokeWidth={2.5} /> New list
          </button>
        </div>
      </header>

      {lists.length > 0 ? (
        <div className="tab-rail" role="tablist" aria-label="Your to-do lists">
          {lists.map((list) => {
            const openCount = tasks.filter(
              (task) => task.listId === list.id && !task.done,
            ).length;
            const active = list.id === selectedList?.id;
            return (
              <button
                key={list.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`rail-pill accent-${accent(list.color)}${active ? " is-active" : ""}`}
                onClick={() => onSelectList(list.id)}
              >
                <span className="rail-emoji" aria-hidden="true">
                  {list.emoji}
                </span>
                <span className="rail-name">{list.name}</span>
                <span className="rail-count">{openCount}</span>
              </button>
            );
          })}
          <button type="button" className="rail-pill rail-add" onClick={onAddList}>
            <Plus size={15} strokeWidth={2.5} /> New list
          </button>
        </div>
      ) : null}

      {selectedList ? (
        <section className="card task-card">
          <div className="list-progress-row">
            <div className="progress-wrap">
              <div className="progress-meta">
                <span>
                  {listTasks.length > 0 && doneCount === listTasks.length
                    ? "All done! Look at you go."
                    : `${doneCount} of ${listTasks.length} scribbled off`}
                </span>
                <strong>{percent}%</strong>
              </div>
              <div
                className="progress-track"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                aria-label="List progress"
              >
                <span className="progress-fill" style={{ width: `${percent}%` }} />
              </div>
            </div>

            <div className="filter-pills" role="group" aria-label="Filter tasks">
              {filterOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`filter-pill${filter === option.id ? " is-active" : ""}`}
                  onClick={() => setFilter(option.id)}
                  aria-pressed={filter === option.id}
                >
                  {option.label}
                  <span>{option.count}</span>
                </button>
              ))}
            </div>
          </div>

          <form className="task-add-form" onSubmit={handleQuickAdd}>
            <input
              ref={addInputRef}
              className="input task-add-input"
              value={newTitle}
              onChange={(event) => setNewTitle(event.target.value)}
              placeholder="What needs doing?"
              aria-label="New task title"
              maxLength={140}
            />
            <label className="task-add-date" title="Due date (optional)">
              <CalendarDays size={16} aria-hidden="true" />
              <input
                type="date"
                value={newDue}
                onChange={(event) => setNewDue(event.target.value)}
                aria-label="Due date"
              />
            </label>
            <select
              className="input select task-add-priority"
              value={newPriority}
              onChange={(event) => setNewPriority(event.target.value as Priority)}
              aria-label="Priority"
              title="Priority"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            <button
              type="submit"
              className="btn btn-primary task-add-submit"
              disabled={!newTitle.trim()}
            >
              <Plus size={17} strokeWidth={2.6} /> Add
            </button>
            <button
              type="button"
              className="icon-btn task-add-details"
              onClick={() => onNewTaskDetails(selectedList.id)}
              title="Add with notes & more options"
              aria-label="Add task with notes and more options"
            >
              <SlidersHorizontal size={17} />
            </button>
          </form>

          {visibleTasks.length > 0 ? (
            <div className="task-list">
              {visibleTasks.map((task) => {
                const overdue = !task.done && task.dueDate && task.dueDate < today;
                return (
                  <article
                    key={task.id}
                    className={`task-row${task.done ? " is-done" : ""}`}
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
                      <Check size={15} strokeWidth={3.4} />
                    </button>

                    <div className="task-row-copy">
                      <button
                        type="button"
                        className="task-row-title"
                        onClick={() => onOpenTask(task)}
                        title="Open task"
                      >
                        {task.title}
                      </button>
                      {task.notes ? (
                        <p className="task-row-notes">{task.notes}</p>
                      ) : null}
                      <div className="task-row-meta">
                        {task.dueDate ? (
                          <span className={`due-chip${overdue ? " is-overdue" : ""}`}>
                            <CalendarDays size={12} strokeWidth={2.4} />
                            {dueLabel(task.dueDate, today)}
                          </span>
                        ) : null}
                        <span className={`priority-chip priority-${task.priority}`}>
                          <Flag size={11} strokeWidth={2.6} />
                          {PRIORITY_LABEL[task.priority]}
                        </span>
                        {task.done && task.completedAt ? (
                          <span className="done-chip">
                            <Check size={11} strokeWidth={3} /> Done{" "}
                            {formatTime(
                              `${String(new Date(task.completedAt).getHours()).padStart(2, "0")}:${String(new Date(task.completedAt).getMinutes()).padStart(2, "0")}`,
                            )}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="task-row-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => onOpenTask(task)}
                        aria-label={`Edit "${task.title}"`}
                        title="Edit task"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn icon-btn-danger"
                        onClick={() => onDeleteTask(task)}
                        aria-label={`Delete "${task.title}"`}
                        title="Delete task"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : listTasks.length === 0 ? (
            <div className="empty-state">
              <EmptySketch className="empty-sketch" />
              <h3 className="empty-title">This list is a blank page.</h3>
              <p className="empty-copy">
                Type your first task above. The little sliders button adds
                notes, dates and priorities if you're feeling fancy.
              </p>
            </div>
          ) : filter === "active" ? (
            <div className="empty-state empty-state-compact">
              <EmptySketch className="empty-sketch" />
              <h3 className="empty-title">Nothing left to do here. Fancy!</h3>
              <p className="empty-copy">Every task on this list is scribbled off.</p>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setFilter("all")}
              >
                Show everything
              </button>
            </div>
          ) : (
            <div className="empty-state empty-state-compact">
              <EmptySketch className="empty-sketch" />
              <h3 className="empty-title">No scribbles crossed off yet.</h3>
              <p className="empty-copy">Tick a checkbox and it'll land here.</p>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setFilter("all")}
              >
                Show everything
              </button>
            </div>
          )}
        </section>
      ) : (
        <section className="card empty-card">
          <EmptySketch className="empty-sketch empty-sketch-large" />
          <div className="empty-copy-wrap">
            <h2 className="empty-title">No lists yet? Let's fix that.</h2>
            <p className="empty-copy">
              Make one for today's missions, one for the house, one for the
              brilliantly half-baked ideas. Add as many as you like.
            </p>
            <div className="empty-actions">
              <button type="button" className="btn btn-primary" onClick={onAddList}>
                <Plus size={18} strokeWidth={2.5} /> Make your first list
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => onNavigate("desk")}
              >
                Back to the desk
              </button>
            </div>
          </div>
        </section>
      )}
    </section>
  );
}
