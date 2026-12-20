import { useState, type FormEvent } from "react";
import { Bell, Check, Trash2 } from "lucide-react";

import { ACCENT_COLORS, accent } from "../lib/accents";
import {
  RECURRENCE_OPTIONS,
  defaultEventSlot,
  recurrenceLabel,
  todayKey,
} from "../lib/dates";
import type { CalendarEvent, Recurrence } from "../types";
import Modal from "./Modal";

export interface EventDraft {
  id?: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string | null;
  notes: string;
  color: string;
  reminderMinutes: number | null;
  recurrence: Recurrence;
}

interface EventModalProps {
  event?: CalendarEvent;
  date?: string;
  onSave: (draft: EventDraft) => string | null;
  onDelete?: (event: CalendarEvent) => void;
  onClose: () => void;
}

const REMINDER_OPTIONS: { value: string; label: string }[] = [
  { value: "none", label: "No reminder" },
  { value: "0", label: "At start time" },
  { value: "5", label: "5 minutes before" },
  { value: "10", label: "10 minutes before" },
  { value: "15", label: "15 minutes before" },
  { value: "30", label: "30 minutes before" },
  { value: "60", label: "1 hour before" },
  { value: "1440", label: "1 day before" },
];

export default function EventModal({
  event,
  date,
  onSave,
  onDelete,
  onClose,
}: EventModalProps) {
  const dateKey = event?.date ?? date ?? todayKey();
  const slot = defaultEventSlot(dateKey);
  const [title, setTitle] = useState(event?.title ?? "");
  const [eventDate, setEventDate] = useState(dateKey);
  const [startTime, setStartTime] = useState(event?.startTime ?? slot.startTime);
  const [endTime, setEndTime] = useState(event ? (event.endTime ?? "") : slot.endTime);
  const [notes, setNotes] = useState(event?.notes ?? "");
  const [color, setColor] = useState(accent(event?.color));
  const [reminder, setReminder] = useState(
    event ? (event.reminderMinutes === null ? "none" : String(event.reminderMinutes)) : "10",
  );
  const [recurrence, setRecurrence] = useState<Recurrence>(
    event?.recurrence ?? "none",
  );
  const [error, setError] = useState<string | null>(null);

  const reminderValue = REMINDER_OPTIONS.some((option) => option.value === reminder)
    ? reminder
    : "none";
  const reminderMinutes = reminderValue === "none" ? null : Number(reminderValue);

  function handleSubmit(formEvent: FormEvent) {
    formEvent.preventDefault();
    if (!title.trim()) {
      setError("Give this plan a title first.");
      return;
    }
    if (!eventDate) {
      setError("Pick a day for this plan.");
      return;
    }
    if (!startTime) {
      setError("A start time would help.");
      return;
    }
    if (endTime && endTime <= startTime) {
      setError("End time needs to be after the start time.");
      return;
    }

    const problem = onSave({
      id: event?.id,
      title: title.trim(),
      date: eventDate,
      startTime,
      endTime: endTime || null,
      notes: notes.trim(),
      color,
      reminderMinutes,
      recurrence,
    });
    if (problem) setError(problem);
  }

  return (
    <Modal
      title={event ? "Edit this plan" : "Pencil something in"}
      eyebrow={event ? "Calendar" : "New event"}
      size="md"
      onClose={onClose}
    >
      <form className="form-stack" onSubmit={handleSubmit}>
        <label className="field">
          <span className="field-label">What's the plan?</span>
          <input
            className="input input-big"
            value={title}
            onChange={(inputEvent) => {
              setTitle(inputEvent.target.value);
              setError(null);
            }}
            placeholder="e.g. Coffee with the good humans"
            maxLength={90}
            autoFocus
          />
        </label>

        <div className="form-row form-row-date">
          <label className="field">
            <span className="field-label">Day</span>
            <input
              className="input"
              type="date"
              value={eventDate}
              onChange={(inputEvent) => setEventDate(inputEvent.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Starts</span>
            <input
              className="input"
              type="time"
              value={startTime}
              onChange={(inputEvent) => setStartTime(inputEvent.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Ends (optional)</span>
            <input
              className="input"
              type="time"
              value={endTime}
              onChange={(inputEvent) => setEndTime(inputEvent.target.value)}
            />
          </label>
        </div>

        <div className="form-row">
          <label className="field">
            <span className="field-label">
              <Bell size={14} /> Reminder
            </span>
            <select
              className="input select"
              value={reminderValue}
              onChange={(inputEvent) => setReminder(inputEvent.target.value)}
            >
              {REMINDER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">Repeats</span>
            <select
              className="input select"
              value={recurrence}
              onChange={(inputEvent) =>
                setRecurrence(inputEvent.target.value as Recurrence)
              }
            >
              {RECURRENCE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="field">
          <span className="field-label">Highlighter</span>
          <div className="color-row color-row-inline" role="group" aria-label="Event color">
            {ACCENT_COLORS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`color-dot accent-${item.id}${color === item.id ? " is-active" : ""}`}
                onClick={() => setColor(item.id)}
                aria-label={item.label}
                aria-pressed={color === item.id}
                title={item.label}
              >
                {color === item.id ? <Check size={15} strokeWidth={3} /> : null}
              </button>
            ))}
          </div>
        </div>

        <div className="reminder-hint">
          <Bell size={14} />
          <span>
            {reminderMinutes === null
              ? "No notification for this one."
              : "Pencilcase will pop a notification while it is running in the background."}
            {event && recurrence !== "none"
              ? ` This event repeats ${recurrenceLabel(recurrence).toLowerCase()} — edits apply to the whole series.`
              : ""}
          </span>
        </div>

        <label className="field">
          <span className="field-label">Notes (optional)</span>
          <textarea
            className="input textarea"
            rows={3}
            value={notes}
            onChange={(inputEvent) => setNotes(inputEvent.target.value)}
            placeholder="Where, who, what to bring…"
            maxLength={600}
          />
        </label>

        {error ? <p className="form-error">{error}</p> : null}

        <div className="modal-actions">
          {event && onDelete ? (
            <button
              type="button"
              className="btn btn-danger-ghost"
              onClick={() => onDelete(event)}
              title="Delete event"
            >
              <Trash2 size={15} /> Delete
            </button>
          ) : null}
          <span className="flex-spacer" />
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            {event ? "Save changes" : "Pencil it in"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
