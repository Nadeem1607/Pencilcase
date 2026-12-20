import { useCallback, useEffect, useRef, useState } from "react";
import { Check, CircleAlert, Info, X } from "lucide-react";

import appIcon from "./assets/app-icon.png";
import CalendarView from "./components/CalendarView";
import CollectionModal, {
  type CollectionDraft,
} from "./components/CollectionModal";
import ConfirmModal from "./components/ConfirmModal";
import ConversionModal, {
  type ConversionDraft,
} from "./components/ConversionModal";
import DeskView from "./components/DeskView";
import EventModal, { type EventDraft } from "./components/EventModal";
import LedgerView from "./components/LedgerView";
import ListsView from "./components/ListsView";
import SettingsModal from "./components/SettingsModal";
import Sidebar from "./components/Sidebar";
import TaskModal, { type TaskDraft } from "./components/TaskModal";
import * as api from "./lib/backend";
import { formatDateLong, todayKey } from "./lib/dates";
import { roundMoney } from "./lib/format";
import { uid } from "./lib/id";
import type {
  AppState,
  CalendarEvent,
  Conversion,
  Entry,
  ModalState,
  Priority,
  SaveState,
  Settings,
  Sheet,
  Task,
  ToastMessage,
  TodoList,
  View,
} from "./types";

function BootScreen({ label }: { label: string }) {
  return (
    <div className="boot-screen">
      <div className="boot-card">
        <img className="boot-mark" src={appIcon} alt="" draggable={false} />
        <div className="boot-word">Pencilcase</div>
        <p>{label}</p>
      </div>
    </div>
  );
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export default function App() {
  const [state, setState] = useState<AppState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [view, setView] = useState<View>("desk");
  const [listId, setListId] = useState("");
  const [sheetId, setSheetId] = useState("");
  const [calendarFocus, setCalendarFocus] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [dataPath, setDataPath] = useState("");

  const hydrated = useRef(false);
  const saveTimer = useRef<number | null>(null);
  const toastTimer = useRef<number | null>(null);
  const toastSeq = useRef(0);

  const showToast = useCallback(
    (message: string, tone: ToastMessage["tone"] = "default") => {
      const id = ++toastSeq.current;
      setToast({ id, message, tone });
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
      toastTimer.current = window.setTimeout(() => {
        setToast((current) => (current?.id === id ? null : current));
      }, 3400);
    },
    [],
  );

  useEffect(() => {
    let alive = true;
    api
      .loadState()
      .then((loaded) => {
        if (!alive) return;
        setState(loaded);
        setListId(loaded.lists[0]?.id ?? "");
        setSheetId(loaded.sheets[0]?.id ?? "");
        hydrated.current = true;
      })
      .catch((error) => {
        if (alive) setLoadError(errorText(error));
      });
    api
      .getDataPath()
      .then((path) => {
        if (alive) setDataPath(path);
      })
      .catch(() => {
        // The path is only shown in Settings; the app works without it.
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!state) return;
    if (!state.lists.some((list) => list.id === listId)) {
      setListId(state.lists[0]?.id ?? "");
    }
    if (!state.sheets.some((sheet) => sheet.id === sheetId)) {
      setSheetId(state.sheets[0]?.id ?? "");
    }
  }, [state, listId, sheetId]);

  useEffect(() => {
    if (!state || !hydrated.current) return;
    setSaveState("saving");
    if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      api
        .saveState(state)
        .then(() => setSaveState("saved"))
        .catch((error) => {
          setSaveState("error");
          showToast(`Couldn't save: ${errorText(error)}`, "danger");
        });
    }, 260);
    return () => {
      if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
    };
  }, [state, showToast]);

  useEffect(() => {
    return () => {
      if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setModal(null);
        return;
      }
      if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey) {
        const destinations: Record<string, View> = {
          "1": "desk",
          "2": "lists",
          "3": "calendar",
          "4": "ledger",
        };
        const destination = destinations[event.key];
        if (destination) {
          event.preventDefault();
          setModal(null);
          setView(destination);
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const mutate = useCallback(
    (updater: (previous: AppState) => AppState) => {
      setState((previous) => (previous ? updater(previous) : previous));
    },
    [],
  );

  const ensureInbox = useCallback((): string => {
    if (!state) return "";
    if (state.lists.length > 0) return state.lists[0].id;
    const inbox: TodoList = {
      id: uid("list"),
      name: "Inbox",
      emoji: "📥",
      color: "sky",
      createdAt: new Date().toISOString(),
    };
    setState((previous) =>
      previous ? { ...previous, lists: [...previous.lists, inbox] } : previous,
    );
    setListId(inbox.id);
    return inbox.id;
  }, [state]);

  /* ------------------------------------------------------------- lists */

  const openNewList = useCallback(() => setModal({ type: "list" }), []);
  const openEditList = useCallback(
    (list: TodoList) => setModal({ type: "list", list }),
    [],
  );

  function handleSaveList(draft: CollectionDraft): string | null {
    const name = draft.name.trim();
    if (!name) return "Give your list a name first.";
    if (draft.id) {
      mutate((previous) => ({
        ...previous,
        lists: previous.lists.map((list) =>
          list.id === draft.id
            ? { ...list, name, emoji: draft.emoji, color: draft.color }
            : list,
        ),
      }));
      showToast("List updated.");
    } else {
      const newList: TodoList = {
        id: uid("list"),
        name,
        emoji: draft.emoji,
        color: draft.color,
        createdAt: new Date().toISOString(),
      };
      mutate((previous) => ({ ...previous, lists: [...previous.lists, newList] }));
      setListId(newList.id);
      setView("lists");
      showToast("Fresh list, who dis?", "success");
    }
    setModal(null);
    return null;
  }

  function requestDeleteList(list: TodoList) {
    const count = state?.tasks.filter((task) => task.listId === list.id).length ?? 0;
    setModal({
      type: "confirm",
      title: "Shred this list?",
      message: `"${list.name}" and ${
        count === 0
          ? "its empty page"
          : `${count} task${count === 1 ? "" : "s"}`
      } will be deleted. This can't be undone.`,
      confirmLabel: "Shred list",
      tone: "danger",
      onConfirm: () => {
        mutate((previous) => ({
          ...previous,
          lists: previous.lists.filter((item) => item.id !== list.id),
          tasks: previous.tasks.filter((task) => task.listId !== list.id),
        }));
        showToast("List shredded. Fresh page!");
      },
    });
  }

  /* ------------------------------------------------------------- tasks */

  const openEditTask = useCallback(
    (task: Task) => setModal({ type: "task", task, listId: task.listId }),
    [],
  );

  function openNewTaskDetails(targetListId: string) {
    if (!state) return;
    if (state.lists.length === 0) ensureInbox();
    const preset = state.lists.some((list) => list.id === targetListId)
      ? targetListId
      : (state.lists[0]?.id ?? "");
    setModal({ type: "task", listId: preset });
  }

  function handleSaveTask(draft: TaskDraft): string | null {
    const title = draft.title.trim();
    if (!title) return "A task needs a little title first.";

    if (draft.id) {
      mutate((previous) => ({
        ...previous,
        tasks: previous.tasks.map((task) =>
          task.id === draft.id
            ? {
                ...task,
                title,
                notes: draft.notes,
                dueDate: draft.dueDate,
                priority: draft.priority,
                listId: draft.listId || task.listId,
              }
            : task,
        ),
      }));
      showToast("Task updated.");
    } else {
      const targetListId =
        draft.listId && state?.lists.some((list) => list.id === draft.listId)
          ? draft.listId
          : ensureInbox();
      const newTask: Task = {
        id: uid("task"),
        listId: targetListId,
        title,
        notes: draft.notes,
        done: false,
        dueDate: draft.dueDate,
        priority: draft.priority,
        createdAt: new Date().toISOString(),
        completedAt: null,
      };
      mutate((previous) => ({ ...previous, tasks: [...previous.tasks, newTask] }));
      setListId(targetListId);
      showToast("Added to the list!", "success");
    }
    setModal(null);
    return null;
  }

  function quickAddTask(
    targetListId: string,
    title: string,
    dueDate: string | null,
    priority: Priority,
  ) {
    const clean = title.trim();
    if (!clean) return;
    const targetId = state?.lists.some((list) => list.id === targetListId)
      ? targetListId
      : ensureInbox();
    const newTask: Task = {
      id: uid("task"),
      listId: targetId,
      title: clean,
      notes: "",
      done: false,
      dueDate,
      priority,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };
    mutate((previous) => ({ ...previous, tasks: [...previous.tasks, newTask] }));
  }

  function quickAddToday(title: string) {
    const clean = title.trim();
    if (!clean) return;
    const preferred = state?.lists.find((list) =>
      list.name.toLowerCase().includes("today"),
    )?.id;
    const targetId = preferred ?? state?.lists[0]?.id ?? ensureInbox();
    const newTask: Task = {
      id: uid("task"),
      listId: targetId,
      title: clean,
      notes: "",
      done: false,
      dueDate: todayKey(),
      priority: "medium",
      createdAt: new Date().toISOString(),
      completedAt: null,
    };
    mutate((previous) => ({ ...previous, tasks: [...previous.tasks, newTask] }));
    showToast("On today's hit list!", "success");
  }

  function toggleTask(taskId: string) {
    const task = state?.tasks.find((item) => item.id === taskId);
    if (!task) return;
    const nextDone = !task.done;
    mutate((previous) => ({
      ...previous,
      tasks: previous.tasks.map((item) =>
        item.id === taskId
          ? {
              ...item,
              done: nextDone,
              completedAt: nextDone ? new Date().toISOString() : null,
            }
          : item,
      ),
    }));
    if (nextDone) showToast("Nice! One less thing.", "success");
  }

  function deleteTask(task: Task) {
    mutate((previous) => ({
      ...previous,
      tasks: previous.tasks.filter((item) => item.id !== task.id),
    }));
    setModal(null);
    showToast("Task deleted.");
  }

  /* ------------------------------------------------------------ events */

  const openNewEvent = useCallback(
    (date?: string) => setModal({ type: "event", date: date ?? todayKey() }),
    [],
  );
  const openEditEvent = useCallback(
    (event: CalendarEvent) => setModal({ type: "event", event }),
    [],
  );
  const handleCalendarFocus = useCallback(() => setCalendarFocus(null), []);

  function handleSaveEvent(draft: EventDraft): string | null {
    const title = draft.title.trim();
    if (!title) return "Give this plan a title first.";
    if (!draft.date) return "Pick a day for this plan.";
    if (!draft.startTime) return "A start time would help.";
    if (draft.endTime && draft.endTime <= draft.startTime) {
      return "End time needs to be after the start time.";
    }

    if (draft.id) {
      mutate((previous) => ({
        ...previous,
        events: previous.events.map((event) =>
          event.id === draft.id
            ? {
                ...event,
                title,
                date: draft.date,
                startTime: draft.startTime,
                endTime: draft.endTime,
                notes: draft.notes,
                color: draft.color,
                reminderMinutes: draft.reminderMinutes,
                recurrence: draft.recurrence,
              }
            : event,
        ),
      }));
      showToast("Event updated.");
    } else {
      const newEvent: CalendarEvent = {
        id: uid("event"),
        title,
        date: draft.date,
        startTime: draft.startTime,
        endTime: draft.endTime,
        notes: draft.notes,
        color: draft.color,
        reminderMinutes: draft.reminderMinutes,
        recurrence: draft.recurrence,
        createdAt: new Date().toISOString(),
      };
      mutate((previous) => ({
        ...previous,
        events: [...previous.events, newEvent],
      }));
      setCalendarFocus(newEvent.date);
      setView("calendar");
      showToast(
        draft.reminderMinutes !== null
          ? "Pencilled in! Reminder is armed."
          : "Pencilled in!",
        "success",
      );
    }
    setModal(null);
    return null;
  }

  function requestDeleteEvent(event: CalendarEvent) {
    setModal({
      type: "confirm",
      title: "Erase this plan?",
      message: `"${event.title}" on ${formatDateLong(event.date)} will be removed from your calendar.`,
      confirmLabel: "Erase event",
      tone: "danger",
      onConfirm: () => {
        mutate((previous) => ({
          ...previous,
          events: previous.events.filter((item) => item.id !== event.id),
        }));
        showToast("Event erased.");
      },
    });
  }

  function openCalendarDate(dateKey: string) {
    setCalendarFocus(dateKey);
    setView("calendar");
  }

  /* ------------------------------------------------------------ ledger */

  const openNewSheet = useCallback(() => setModal({ type: "sheet" }), []);
  const openEditSheet = useCallback(
    (sheet: Sheet) => setModal({ type: "sheet", sheet }),
    [],
  );

  function handleSaveSheet(draft: CollectionDraft): string | null {
    const name = draft.name.trim();
    if (!name) return "Give your sheet a name first.";
    if (draft.id) {
      mutate((previous) => ({
        ...previous,
        sheets: previous.sheets.map((sheet) =>
          sheet.id === draft.id
            ? {
                ...sheet,
                name,
                emoji: draft.emoji,
                color: draft.color,
                currency: draft.currency || sheet.currency || "USD",
              }
            : sheet,
        ),
      }));
      showToast("Sheet updated.");
    } else {
      const newSheet: Sheet = {
        id: uid("sheet"),
        name,
        emoji: draft.emoji,
        color: draft.color,
        currency: draft.currency || "USD",
        createdAt: new Date().toISOString(),
      };
      mutate((previous) => ({ ...previous, sheets: [...previous.sheets, newSheet] }));
      setSheetId(newSheet.id);
      setView("ledger");
      showToast("Fresh sheet, crisp edges.", "success");
    }
    setModal(null);
    return null;
  }

  function requestDeleteSheet(sheet: Sheet) {
    const count =
      state?.entries.filter((entry) => entry.sheetId === sheet.id).length ?? 0;
    setModal({
      type: "confirm",
      title: "Shred this sheet?",
      message: `"${sheet.name}" and ${
        count === 0 ? "its empty grid" : `${count} row${count === 1 ? "" : "s"}`
      } will be deleted. This can't be undone.`,
      confirmLabel: "Shred sheet",
      tone: "danger",
      onConfirm: () => {
        mutate((previous) => {
          const removedConversions = new Set(
            previous.conversions
              .filter(
                (conversion) =>
                  conversion.fromSheetId === sheet.id ||
                  conversion.toSheetId === sheet.id,
              )
              .map((conversion) => conversion.id),
          );
          return {
            ...previous,
            sheets: previous.sheets.filter((item) => item.id !== sheet.id),
            entries: previous.entries.filter(
              (entry) =>
                entry.sheetId !== sheet.id &&
                !(entry.conversionId && removedConversions.has(entry.conversionId)),
            ),
            conversions: previous.conversions.filter(
              (conversion) => !removedConversions.has(conversion.id),
            ),
          };
        });
        showToast("Sheet shredded. Fresh page!");
      },
    });
  }

  function addEntry(targetSheetId: string): string {
    const id = uid("entry");
    const entry: Entry = {
      id,
      sheetId: targetSheetId,
      date: todayKey(),
      description: "",
      category: "",
      kind: "expense",
      amount: 0,
      createdAt: new Date().toISOString(),
    };
    mutate((previous) => ({ ...previous, entries: [...previous.entries, entry] }));
    return id;
  }

  function updateEntry(entryId: string, patch: Partial<Entry>) {
    mutate((previous) => ({
      ...previous,
      entries: previous.entries.map((entry) =>
        entry.id === entryId ? { ...entry, ...patch } : entry,
      ),
    }));
  }

  function deleteEntry(entry: Entry) {
    const conversionId = entry.conversionId;
    mutate((previous) => ({
      ...previous,
      entries: previous.entries.filter(
        (item) =>
          item.id !== entry.id &&
          (!conversionId || item.conversionId !== conversionId),
      ),
      conversions: conversionId
        ? previous.conversions.filter((item) => item.id !== conversionId)
        : previous.conversions,
    }));
    showToast(
      conversionId
        ? "Conversion and both transfer rows removed."
        : "Row removed.",
    );
  }

  const openNewConversion = useCallback(
    (fromSheetId?: string) => setModal({ type: "conversion", fromSheetId }),
    [],
  );

  function handleSaveConversion(draft: ConversionDraft): string | null {
    const fromSheet = state?.sheets.find((sheet) => sheet.id === draft.fromSheetId);
    const toSheet = state?.sheets.find((sheet) => sheet.id === draft.toSheetId);
    if (!fromSheet || !toSheet || fromSheet.id === toSheet.id) {
      return "Pick two different sheets for this conversion.";
    }
    if (!draft.date) return "Pick a date for this conversion.";
    if (!Number.isFinite(draft.fromAmount) || draft.fromAmount <= 0) {
      return "Enter an amount greater than zero.";
    }
    if (!Number.isFinite(draft.rate) || draft.rate <= 0) {
      return "Fetch a rate for that day, or enter one manually.";
    }

    const conversionId = uid("conversion");
    const fromAmount = roundMoney(draft.fromAmount);
    const toAmount = roundMoney(fromAmount * draft.rate);
    const note = draft.note.trim() || "Wire transfer";
    const description = `${note} · ${fromSheet.currency} → ${toSheet.currency}`.slice(
      0,
      120,
    );
    const createdAt = new Date().toISOString();
    const conversion: Conversion = {
      id: conversionId,
      date: draft.date,
      fromSheetId: fromSheet.id,
      toSheetId: toSheet.id,
      fromCurrency: fromSheet.currency,
      toCurrency: toSheet.currency,
      fromAmount,
      toAmount,
      rate: draft.rate,
      rateDate: draft.rateDate || draft.date,
      note,
      createdAt,
    };
    const transferEntries: Entry[] = [
      {
        id: uid("entry"),
        sheetId: fromSheet.id,
        date: draft.date,
        description,
        category: "Transfer",
        kind: "expense",
        amount: fromAmount,
        conversionId,
        createdAt,
      },
      {
        id: uid("entry"),
        sheetId: toSheet.id,
        date: draft.date,
        description,
        category: "Transfer",
        kind: "income",
        amount: toAmount,
        conversionId,
        createdAt,
      },
    ];

    mutate((previous) => ({
      ...previous,
      conversions: [...previous.conversions, conversion],
      entries: [...previous.entries, ...transferEntries],
    }));
    setSheetId(fromSheet.id);
    setView("ledger");
    setModal(null);
    showToast(
      `Converted ${fromSheet.currency} → ${toSheet.currency} at the ${draft.date} rate.`,
      "success",
    );
    return null;
  }

  function requestDeleteConversion(conversion: Conversion) {
    setModal({
      type: "confirm",
      title: "Delete this conversion?",
      message: `This removes the ${conversion.fromCurrency} → ${conversion.toCurrency} conversion on ${formatDateLong(conversion.date)} and its two transfer rows.`,
      confirmLabel: "Delete conversion",
      tone: "danger",
      onConfirm: () => {
        mutate((previous) => ({
          ...previous,
          conversions: previous.conversions.filter(
            (item) => item.id !== conversion.id,
          ),
          entries: previous.entries.filter(
            (entry) => entry.conversionId !== conversion.id,
          ),
        }));
        showToast("Conversion and transfer rows deleted.");
      },
    });
  }

  /* ---------------------------------------------------------- settings */

  function updateSettings(patch: Partial<Settings>) {
    mutate((previous) => ({
      ...previous,
      settings: { ...previous.settings, ...patch },
    }));
  }

  function handleWipeData() {
    mutate((previous) => ({
      ...previous,
      lists: [],
      tasks: [],
      events: [],
      sheets: [],
      entries: [],
      conversions: [],
    }));
    setListId("");
    setSheetId("");
    setCalendarFocus(null);
    setView("desk");
    setModal(null);
    showToast("All clear. Blank canvas, sharp pencil.");
  }

  function openSettings() {
    api
      .getDataPath()
      .then((path) => setDataPath(path))
      .catch(() => {});
    setModal({ type: "settings" });
  }

  /* ------------------------------------------------------------ render */

  if (loadError) {
    return (
      <div className="boot-screen">
        <div className="boot-card">
          <img className="boot-mark" src={appIcon} alt="" draggable={false} />
          <div className="boot-word">Pencil jam.</div>
          <p>{loadError}</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => window.location.reload()}
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!state) {
    return <BootScreen label="Sharpening pencils…" />;
  }

  function renderModal() {
    if (!modal || !state) return null;
    switch (modal.type) {
      case "list":
        return (
          <CollectionModal
            kind="list"
            initial={
              modal.list
                ? {
                    id: modal.list.id,
                    name: modal.list.name,
                    emoji: modal.list.emoji,
                    color: modal.list.color,
                  }
                : undefined
            }
            onSave={handleSaveList}
            onClose={() => setModal(null)}
          />
        );
      case "sheet":
        return (
          <CollectionModal
            kind="sheet"
            initial={
              modal.sheet
                ? {
                    id: modal.sheet.id,
                    name: modal.sheet.name,
                    emoji: modal.sheet.emoji,
                    color: modal.sheet.color,
                    currency: modal.sheet.currency,
                  }
                : undefined
            }
            onSave={handleSaveSheet}
            onClose={() => setModal(null)}
          />
        );
      case "conversion":
        return (
          <ConversionModal
            sheets={state.sheets}
            initialFromSheetId={modal.fromSheetId ?? sheetId}
            onSave={handleSaveConversion}
            onClose={() => setModal(null)}
          />
        );
      case "task":
        return (
          <TaskModal
            lists={state.lists}
            task={modal.task}
            defaultListId={modal.listId ?? listId}
            onSave={handleSaveTask}
            onDelete={deleteTask}
            onClose={() => setModal(null)}
          />
        );
      case "event":
        return (
          <EventModal
            event={modal.event}
            date={modal.date}
            onSave={handleSaveEvent}
            onDelete={requestDeleteEvent}
            onClose={() => setModal(null)}
          />
        );
      case "settings":
        return (
          <SettingsModal
            settings={state.settings}
            dataPath={dataPath}
            onUpdateSettings={updateSettings}
            onWipeData={handleWipeData}
            onClose={() => setModal(null)}
          />
        );
      case "confirm":
        return (
          <ConfirmModal
            title={modal.title}
            message={modal.message}
            confirmLabel={modal.confirmLabel}
            cancelLabel={modal.cancelLabel}
            tone={modal.tone}
            onConfirm={modal.onConfirm}
            onClose={() => setModal(null)}
          />
        );
    }
  }

  return (
    <div className="app-shell">
      <div className="titlebar-drag" data-tauri-drag-region />
      <Sidebar
        view={view}
        onNavigate={setView}
        lists={state.lists}
        tasks={state.tasks}
        activeListId={listId}
        onSelectList={(id) => {
          setListId(id);
          setView("lists");
        }}
        onAddList={openNewList}
        onOpenSettings={openSettings}
        notificationsEnabled={state.settings.notificationsEnabled}
        saveState={saveState}
      />

      <main className="main-area" key={view}>
        {view === "desk" ? (
          <DeskView
            state={state}
            activeSheetId={sheetId}
            onNavigate={setView}
            onQuickAddToday={quickAddToday}
            onToggleTask={toggleTask}
            onOpenTask={openEditTask}
            onOpenCalendarDate={openCalendarDate}
            onNewEvent={() => openNewEvent(todayKey())}
            onOpenLedger={() => setView("ledger")}
          />
        ) : null}

        {view === "lists" ? (
          <ListsView
            lists={state.lists}
            tasks={state.tasks}
            selectedListId={listId}
            onSelectList={setListId}
            onAddList={openNewList}
            onEditList={openEditList}
            onDeleteList={requestDeleteList}
            onQuickAddTask={quickAddTask}
            onToggleTask={toggleTask}
            onOpenTask={openEditTask}
            onDeleteTask={deleteTask}
            onNewTaskDetails={openNewTaskDetails}
            onNavigate={setView}
          />
        ) : null}

        {view === "calendar" ? (
          <CalendarView
            events={state.events}
            focusDate={calendarFocus}
            onFocusHandled={handleCalendarFocus}
            onNewEvent={openNewEvent}
            onEditEvent={openEditEvent}
          />
        ) : null}

        {view === "ledger" ? (
          <LedgerView
            sheets={state.sheets}
            entries={state.entries}
            conversions={state.conversions}
            selectedSheetId={sheetId}
            onSelectSheet={setSheetId}
            onAddSheet={openNewSheet}
            onEditSheet={openEditSheet}
            onDeleteSheet={requestDeleteSheet}
            onAddEntry={addEntry}
            onUpdateEntry={updateEntry}
            onDeleteEntry={deleteEntry}
            onOpenConversion={openNewConversion}
            onDeleteConversion={requestDeleteConversion}
          />
        ) : null}
      </main>

      {renderModal()}

      {toast ? (
        <div className={`toast is-${toast.tone}`} role="status" key={toast.id}>
          <span className="toast-icon" aria-hidden="true">
            {toast.tone === "success" ? (
              <Check size={16} strokeWidth={3} />
            ) : toast.tone === "danger" ? (
              <CircleAlert size={16} />
            ) : (
              <Info size={16} />
            )}
          </span>
          <span className="toast-message">{toast.message}</span>
          <button
            type="button"
            className="toast-close"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
          >
            <X size={14} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
