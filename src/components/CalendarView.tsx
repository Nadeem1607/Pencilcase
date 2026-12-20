import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pencil,
  Plus,
  Repeat,
  Search,
  X,
} from "lucide-react";

import { accent } from "../lib/accents";
import {
  WEEKDAYS,
  dayNumber,
  formatDateLong,
  formatTimeRange,
  fromKey,
  humanReminder,
  monthMatrix,
  monthName,
  nextOccurrence,
  occurrencesInRange,
  recurrenceLabel,
  relativeDay,
  shiftMonth,
  toKey,
  todayKey,
  weekdayName,
} from "../lib/dates";
import type { CalendarEvent } from "../types";
import { EmptySketch, PencilGlyph, Squiggle } from "./PencilDoodles";

interface CalendarViewProps {
  events: CalendarEvent[];
  focusDate: string | null;
  onFocusHandled: () => void;
  onNewEvent: (date: string) => void;
  onEditEvent: (event: CalendarEvent) => void;
}

interface EventOccurrence {
  key: string;
  event: CalendarEvent;
  date: string;
}

function compactTime(hhmm: string): string {
  const [hourText, minuteText] = hhmm.split(":");
  const hour = Number(hourText);
  const minute = Number(minuteText);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return hhmm;
  const suffix = hour >= 12 ? "p" : "a";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return minute === 0
    ? `${hour12}${suffix}`
    : `${hour12}:${String(minute).padStart(2, "0")}${suffix}`;
}

function sortOccurrences(a: EventOccurrence, b: EventOccurrence): number {
  return (
    a.event.startTime.localeCompare(b.event.startTime) ||
    a.event.createdAt.localeCompare(b.event.createdAt)
  );
}

export default function CalendarView({
  events,
  focusDate,
  onFocusHandled,
  onNewEvent,
  onEditEvent,
}: CalendarViewProps) {
  const today = todayKey();
  const start = fromKey(focusDate ?? today);
  const [cursor, setCursor] = useState({
    year: start.getFullYear(),
    monthIndex: start.getMonth(),
  });
  const [selectedDate, setSelectedDate] = useState(focusDate ?? today);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!focusDate) return;
    const date = fromKey(focusDate);
    setCursor({ year: date.getFullYear(), monthIndex: date.getMonth() });
    setSelectedDate(focusDate);
    onFocusHandled();
  }, [focusDate, onFocusHandled]);

  const days = useMemo(
    () => monthMatrix(cursor.year, cursor.monthIndex),
    [cursor.year, cursor.monthIndex],
  );

  const eventsByDate = useMemo(() => {
    const map = new Map<string, EventOccurrence[]>();
    const rangeStart = toKey(days[0]);
    const rangeEnd = toKey(days[days.length - 1]);
    for (const event of events) {
      for (const date of occurrencesInRange(event, rangeStart, rangeEnd)) {
        const occurrence: EventOccurrence = {
          key: `${event.id}@${date}`,
          event,
          date,
        };
        const bucket = map.get(date);
        if (bucket) bucket.push(occurrence);
        else map.set(date, [occurrence]);
      }
    }
    for (const bucket of map.values()) bucket.sort(sortOccurrences);
    return map;
  }, [events, days]);

  const monthPlanCount = days
    .filter((date) => date.getMonth() === cursor.monthIndex)
    .reduce((total, date) => total + (eventsByDate.get(toKey(date))?.length ?? 0), 0);

  const selectedEvents = eventsByDate.get(selectedDate) ?? [];
  const selectedIsToday = selectedDate === today;
  const selectedDateObj = fromKey(selectedDate);

  const normalizedQuery = query.trim().toLowerCase();
  const searchResults = useMemo(() => {
    if (!normalizedQuery) return [];
    return events
      .filter((event) => event.title.toLowerCase().includes(normalizedQuery))
      .map((event) => ({
        event,
        date:
          event.recurrence === "none"
            ? event.date
            : (nextOccurrence(event, today) ?? event.date),
      }))
      .sort(
        (a, b) =>
          a.date.localeCompare(b.date) ||
          a.event.startTime.localeCompare(b.event.startTime),
      );
  }, [events, normalizedQuery, today]);

  function moveMonth(delta: number) {
    const next = shiftMonth(cursor.year, cursor.monthIndex, delta);
    setCursor(next);
    const firstOfMonth = new Date(next.year, next.monthIndex, 1);
    const todayDate = fromKey(today);
    const todayIsHere =
      todayDate.getFullYear() === next.year &&
      todayDate.getMonth() === next.monthIndex;
    setSelectedDate(todayIsHere ? today : toKey(firstOfMonth));
  }

  function goToday() {
    const now = fromKey(today);
    setCursor({ year: now.getFullYear(), monthIndex: now.getMonth() });
    setSelectedDate(today);
  }

  function openSearchResult(result: { event: CalendarEvent; date: string }) {
    const date = fromKey(result.date);
    setCursor({ year: date.getFullYear(), monthIndex: date.getMonth() });
    setSelectedDate(result.date);
    setQuery("");
  }

  return (
    <section className="view calendar-view">
      <header className="view-head">
        <div className="view-head-copy">
          <div className="eyebrow">
            Local calendar · {monthPlanCount}{" "}
            {monthPlanCount === 1 ? "plan" : "plans"} this month
          </div>
          <h1 className="view-title accent-yellow">
            <span className="title-text">{monthName(`${cursor.year}-${String(cursor.monthIndex + 1).padStart(2, "0")}-01`)}</span>{" "}
            <span className="title-year">{cursor.year}</span>
            <Squiggle className="title-squiggle" />
          </h1>
          <p className="view-sub">
            All yours. Nothing connected, nothing shared, nothing syncing.
          </p>
        </div>
        <div className="view-actions calendar-actions">
          <div className="month-nav" role="group" aria-label="Change month">
            <button
              type="button"
              className="icon-btn round"
              onClick={() => moveMonth(-1)}
              aria-label="Previous month"
              title="Previous month"
            >
              <ChevronLeft size={19} />
            </button>
            <button type="button" className="btn btn-ghost btn-small" onClick={goToday}>
              Today
            </button>
            <button
              type="button"
              className="icon-btn round"
              onClick={() => moveMonth(1)}
              aria-label="Next month"
              title="Next month"
            >
              <ChevronRight size={19} />
            </button>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNewEvent(selectedDate)}
          >
            <CalendarPlus size={18} strokeWidth={2.4} /> New event
          </button>
        </div>
      </header>

      <div className="calendar-search card">
        <Search size={17} className="calendar-search-icon" aria-hidden="true" />
        <input
          className="calendar-search-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search events by title — no date needed…"
          aria-label="Search events by title"
        />
        {query ? (
          <button
            type="button"
            className="icon-btn calendar-search-clear"
            onClick={() => setQuery("")}
            aria-label="Clear event search"
            title="Clear search"
          >
            <X size={15} />
          </button>
        ) : null}
      </div>

      {normalizedQuery ? (
        <section className="card calendar-search-results" aria-label="Event search results">
          <div className="card-head">
            <div>
              <div className="eyebrow">Search results</div>
              <h2 className="card-title">
                {searchResults.length}{" "}
                {searchResults.length === 1 ? "match" : "matches"} for “{query.trim()}”
              </h2>
            </div>
          </div>
          {searchResults.length > 0 ? (
            <div className="search-result-list">
              {searchResults.map((result) => (
                <button
                  key={result.event.id}
                  type="button"
                  className={`search-result-row accent-${accent(result.event.color)}`}
                  onClick={() => openSearchResult(result)}
                  title="Jump to this event"
                >
                  <span className="search-result-dot" aria-hidden="true" />
                  <span className="search-result-copy">
                    <span className="search-result-title">{result.event.title}</span>
                    <span className="search-result-meta">
                      {formatDateLong(result.date)} ·{" "}
                      {formatTimeRange(result.event.startTime, result.event.endTime)}
                      {result.event.recurrence !== "none"
                        ? ` · ${recurrenceLabel(result.event.recurrence)}`
                        : ""}
                    </span>
                  </span>
                  <span className="search-result-jump">
                    Show <ChevronRight size={14} />
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="search-empty">
              No events match “{query.trim()}”. Try another title or clear the
              search.
            </p>
          )}
        </section>
      ) : null}

      <div className="calendar-layout">
        <div className="card calendar-card">
          <div className="cal-weekdays" aria-hidden="true">
            {WEEKDAYS.map((weekday) => (
              <span
                key={weekday}
                className={weekday === "Sun" || weekday === "Sat" ? "is-weekend" : ""}
              >
                {weekday}
              </span>
            ))}
          </div>

          <div className="cal-grid">
            {days.map((date) => {
              const key = toKey(date);
              const dayEvents = eventsByDate.get(key) ?? [];
              const inMonth = date.getMonth() === cursor.monthIndex;
              const isToday = key === today;
              const isSelected = key === selectedDate;
              return (
                <div
                  key={key}
                  className={`cal-cell${inMonth ? "" : " is-outside"}${isToday ? " is-today" : ""}${isSelected ? " is-selected" : ""}`}
                  onClick={() => setSelectedDate(key)}
                  onDoubleClick={() => onNewEvent(key)}
                  title="Double-click to add an event"
                >
                  <div className="cal-cell-top">
                    <button
                      type="button"
                      className="cal-day-btn"
                      onClick={(event) => {
                        event.stopPropagation();
                        setSelectedDate(key);
                      }}
                      aria-label={`${formatDateLong(key)}, ${dayEvents.length} ${dayEvents.length === 1 ? "event" : "events"}`}
                      aria-pressed={isSelected}
                    >
                      {date.getDate()}
                    </button>
                    {isToday ? <span className="cal-today-tag">today</span> : null}
                  </div>

                  {dayEvents.length > 0 ? (
                    <div className="cal-chips">
                      {dayEvents.slice(0, 2).map((occurrence) => (
                        <button
                          key={occurrence.key}
                          type="button"
                          className={`cal-chip accent-${accent(occurrence.event.color)}`}
                          onClick={(clickEvent) => {
                            clickEvent.stopPropagation();
                            onEditEvent(occurrence.event);
                          }}
                          title={`${occurrence.event.title} · ${formatTimeRange(occurrence.event.startTime, occurrence.event.endTime)}`}
                        >
                          <span className="cal-chip-time">
                            {compactTime(occurrence.event.startTime)}
                          </span>
                          <span className="cal-chip-title">
                            {occurrence.event.title}
                          </span>
                        </button>
                      ))}
                      {dayEvents.length > 2 ? (
                        <button
                          type="button"
                          className="cal-more"
                          onClick={(clickEvent) => {
                            clickEvent.stopPropagation();
                            setSelectedDate(key);
                          }}
                        >
                          +{dayEvents.length - 2} more
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        <aside className="card day-panel" aria-label={`Plans for ${formatDateLong(selectedDate)}`}>
          <div className={`day-panel-head accent-${selectedIsToday ? "yellow" : "sky"}`}>
            <div className="day-big" aria-hidden="true">
              {dayNumber(selectedDate)}
            </div>
            <div className="day-head-copy">
              <div className="eyebrow">{weekdayName(selectedDate)}</div>
              <h2 className="day-month">
                {monthName(selectedDate)} {selectedDateObj.getFullYear()}
              </h2>
              <div className="day-relative">
                {selectedIsToday ? "Today — right now-ish" : relativeDay(selectedDate, today)}
                {selectedEvents.length > 0
                  ? ` · ${selectedEvents.length} ${selectedEvents.length === 1 ? "plan" : "plans"}`
                  : ""}
              </div>
            </div>
          </div>

          <div className="day-panel-body">
            {selectedEvents.length > 0 ? (
              selectedEvents.map((occurrence) => {
                const event = occurrence.event;
                return (
                  <button
                    key={occurrence.key}
                    type="button"
                    className={`day-event accent-${accent(event.color)}`}
                    onClick={() => onEditEvent(event)}
                    title="Edit event"
                  >
                    <span className="day-event-top">
                      <span className="day-event-time">
                        <Clock size={12} strokeWidth={2.4} />
                        {formatTimeRange(event.startTime, event.endTime)}
                      </span>
                      <span
                        className={`day-event-reminder${event.reminderMinutes !== null ? " is-on" : ""}`}
                      >
                        <Bell size={11} strokeWidth={2.4} />
                        {event.reminderMinutes === null
                          ? "No reminder"
                          : humanReminder(event.reminderMinutes)}
                      </span>
                    </span>
                    <span className="day-event-title">{event.title}</span>
                    {event.recurrence !== "none" ? (
                      <span className="day-event-recurrence">
                        <Repeat size={11} /> {recurrenceLabel(event.recurrence)}
                      </span>
                    ) : null}
                    {event.notes ? (
                      <span className="day-event-notes">{event.notes}</span>
                    ) : null}
                    <span className="day-event-edit">
                      <Pencil size={12} /> Click to edit
                    </span>
                  </button>
                );
              })
            ) : (
              <div className="day-empty">
                {selectedIsToday ? (
                  <EmptySketch className="empty-sketch day-empty-sketch" />
                ) : (
                  <PencilGlyph className="day-empty-pencil" />
                )}
                <strong>Nothing pencilled in.</strong>
                <p>
                  {selectedIsToday
                    ? "A wide-open day. Protect it, or fill it with something lovely."
                    : "A blank page of a day. Double-click it in the grid or add a plan below."}
                </p>
              </div>
            )}
          </div>

          <div className="day-panel-foot">
            <button
              type="button"
              className="btn btn-soft day-add-btn"
              onClick={() => onNewEvent(selectedDate)}
            >
              <Plus size={17} strokeWidth={2.5} /> Add event on{" "}
              {selectedIsToday ? "today" : relativeDay(selectedDate, today).toLowerCase()}
            </button>
            <p className="day-footnote">Double-click any day to doodle in a plan.</p>
          </div>
        </aside>
      </div>
    </section>
  );
}
