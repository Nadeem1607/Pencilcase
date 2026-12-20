export type View = "desk" | "lists" | "calendar" | "ledger";

export type AccentColor = "yellow" | "pink" | "mint" | "sky" | "lavender" | "orange";

export type Priority = "low" | "medium" | "high";

export type EntryKind = "income" | "expense";

export type Recurrence = "none" | "daily" | "weekly" | "monthly" | "yearly";

export interface TodoList {
  id: string;
  name: string;
  emoji: string;
  color: AccentColor | string;
  createdAt: string;
}

export interface Task {
  id: string;
  listId: string;
  title: string;
  notes: string;
  done: boolean;
  dueDate: string | null;
  priority: Priority;
  createdAt: string;
  completedAt: string | null;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string | null;
  notes: string;
  color: AccentColor | string;
  reminderMinutes: number | null;
  recurrence: Recurrence;
  createdAt: string;
}

export interface Sheet {
  id: string;
  name: string;
  emoji: string;
  color: AccentColor | string;
  currency: string;
  createdAt: string;
}

export interface Entry {
  id: string;
  sheetId: string;
  date: string;
  description: string;
  category: string;
  kind: EntryKind;
  amount: number;
  conversionId?: string | null;
  createdAt: string;
}

export interface Conversion {
  id: string;
  date: string;
  fromSheetId: string;
  toSheetId: string;
  fromCurrency: string;
  toCurrency: string;
  fromAmount: number;
  toAmount: number;
  rate: number;
  rateDate: string;
  note: string;
  createdAt: string;
}

export interface Settings {
  displayName: string;
  notificationsEnabled: boolean;
}

export interface AppState {
  version: number;
  lists: TodoList[];
  tasks: Task[];
  events: CalendarEvent[];
  sheets: Sheet[];
  entries: Entry[];
  conversions: Conversion[];
  settings: Settings;
}

export type SaveState = "idle" | "saving" | "saved" | "error";

export interface ToastMessage {
  id: number;
  message: string;
  tone: "default" | "success" | "danger";
}

export type ModalState =
  | { type: "list"; list?: TodoList }
  | { type: "task"; task?: Task; listId?: string }
  | { type: "event"; event?: CalendarEvent; date?: string }
  | { type: "sheet"; sheet?: Sheet }
  | { type: "conversion"; fromSheetId?: string }
  | { type: "settings" }
  | {
      type: "confirm";
      title: string;
      message: string;
      confirmLabel: string;
      cancelLabel?: string;
      tone?: "danger" | "normal";
      onConfirm: () => void;
    };
