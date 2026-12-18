import { useState, type FormEvent } from "react";
import { Flag, Trash2 } from "lucide-react";

import type { Priority, Task, TodoList } from "../types";
import Modal from "./Modal";

export interface TaskDraft {
  id?: string;
  listId: string;
  title: string;
  notes: string;
  dueDate: string | null;
  priority: Priority;
}

interface TaskModalProps {
  lists: TodoList[];
  task?: Task;
  defaultListId?: string;
  onSave: (draft: TaskDraft) => string | null;
  onDelete?: (task: Task) => void;
  onClose: () => void;
}

const PRIORITIES: { id: Priority; label: string }[] = [
  { id: "low", label: "Low" },
  { id: "medium", label: "Medium" },
  { id: "high", label: "High" },
];

export default function TaskModal({
  lists,
  task,
  defaultListId,
  onSave,
  onDelete,
  onClose,
}: TaskModalProps) {
  const fallbackListId =
    lists.find((list) => list.id === defaultListId)?.id ?? lists[0]?.id ?? "";
  const [title, setTitle] = useState(task?.title ?? "");
  const [listId, setListId] = useState(task?.listId ?? fallbackListId);
  const [dueDate, setDueDate] = useState(task?.dueDate ?? "");
  const [priority, setPriority] = useState<Priority>(task?.priority ?? "medium");
  const [notes, setNotes] = useState(task?.notes ?? "");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) {
      setError("A task needs a little title first.");
      return;
    }
    const problem = onSave({
      id: task?.id,
      listId: lists.some((list) => list.id === listId) ? listId : fallbackListId,
      title: title.trim(),
      notes: notes.trim(),
      dueDate: dueDate || null,
      priority,
    });
    if (problem) setError(problem);
  }

  return (
    <Modal
      title={task ? "Edit this task" : "Add a task"}
      eyebrow={task ? "To-do" : "New scribble"}
      size="md"
      onClose={onClose}
    >
      <form className="form-stack" onSubmit={handleSubmit}>
        <label className="field">
          <span className="field-label">What needs doing?</span>
          <input
            className="input input-big"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              setError(null);
            }}
            placeholder="e.g. Finally book that dentist thing"
            maxLength={140}
            autoFocus
          />
        </label>

        <div className="form-row">
          <label className="field">
            <span className="field-label">List</span>
            {lists.length > 0 ? (
              <select
                className="input select"
                value={lists.some((list) => list.id === listId) ? listId : fallbackListId}
                onChange={(event) => setListId(event.target.value)}
              >
                {lists.map((list) => (
                  <option key={list.id} value={list.id}>
                    {list.emoji} {list.name}
                  </option>
                ))}
              </select>
            ) : (
              <div className="inline-note">No lists yet — I'll tuck it into a fresh Inbox.</div>
            )}
          </label>
          <label className="field">
            <span className="field-label">Due date (optional)</span>
            <input
              className="input"
              type="date"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
            />
          </label>
        </div>

        <div className="field">
          <span className="field-label">Priority</span>
          <div className="segmented priority-segmented" role="group" aria-label="Priority">
            {PRIORITIES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`segment priority-${item.id}${priority === item.id ? " is-active" : ""}`}
                onClick={() => setPriority(item.id)}
                aria-pressed={priority === item.id}
              >
                <Flag size={14} strokeWidth={2.5} />
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <label className="field">
          <span className="field-label">Notes (optional)</span>
          <textarea
            className="input textarea"
            rows={3}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Tiny details, links, or a pep talk…"
            maxLength={600}
          />
        </label>

        {error ? <p className="form-error">{error}</p> : null}

        <div className="modal-actions">
          {task && onDelete ? (
            <button
              type="button"
              className="btn btn-danger-ghost"
              onClick={() => onDelete(task)}
              title="Delete task"
            >
              <Trash2 size={15} /> Delete
            </button>
          ) : null}
          <span className="flex-spacer" />
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            {task ? "Save changes" : "Add task"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
