import { invoke } from "@tauri-apps/api/core";

import type {
  AppState,
  CalendarEvent,
  Entry,
  Sheet,
  Task,
  TodoList,
} from "../types";
import { addDays, pad2, toKey, todayKey } from "./dates";

export function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

const BROWSER_KEY = "pencilcase.browser.state.v1";

function thisMonthDay(now: Date, wanted: number): string {
  const day = Math.min(Math.max(wanted, 1), now.getDate());
  return toKey(new Date(now.getFullYear(), now.getMonth(), day));
}

/**
 * Browser-preview data only. The real app gets its starter desk from Rust
 * (`seed.rs`) and stores it in ~/Library/Application Support.
 */
function browserDemoState(): AppState {
  const now = new Date();
  const nowIso = now.toISOString();
  const today = todayKey(now);
  const tomorrow = addDays(today, 1);

  const lists: TodoList[] = [
    { id: "list-today", name: "Today's mission", emoji: "🚀", color: "yellow", createdAt: nowIso },
    { id: "list-home", name: "Around the house", emoji: "🪴", color: "mint", createdAt: nowIso },
    { id: "list-ideas", name: "Big ideas", emoji: "💡", color: "lavender", createdAt: nowIso },
  ];

  const tasks: Task[] = [
    {
      id: "task-sketch-week",
      listId: "list-today",
      title: "Sketch the week ahead",
      notes: "Three big rocks, not seventeen tiny pebbles.",
      done: false,
      dueDate: today,
      priority: "high",
      createdAt: nowIso,
      completedAt: null,
    },
    {
      id: "task-emails",
      listId: "list-today",
      title: "Reply to the 3 emails hiding in my inbox",
      notes: "",
      done: false,
      dueDate: today,
      priority: "medium",
      createdAt: nowIso,
      completedAt: null,
    },
    {
      id: "task-chai",
      listId: "list-today",
      title: "Take a proper chai break",
      notes: "No phone. Just chai.",
      done: false,
      dueDate: null,
      priority: "low",
      createdAt: nowIso,
      completedAt: null,
    },
    {
      id: "task-desk",
      listId: "list-today",
      title: "Clear the desk (emotionally too)",
      notes: "",
      done: true,
      dueDate: today,
      priority: "medium",
      createdAt: nowIso,
      completedAt: nowIso,
    },
    {
      id: "task-plants",
      listId: "list-home",
      title: "Water the plants (they're judging)",
      notes: "",
      done: false,
      dueDate: today,
      priority: "medium",
      createdAt: nowIso,
      completedAt: null,
    },
    {
      id: "task-oatmilk",
      listId: "list-home",
      title: "Buy oat milk & sticky notes",
      notes: "The two food groups.",
      done: false,
      dueDate: tomorrow,
      priority: "low",
      createdAt: nowIso,
      completedAt: null,
    },
    {
      id: "task-drawer",
      listId: "list-home",
      title: "Finally organise the stationery drawer",
      notes: "",
      done: true,
      dueDate: null,
      priority: "low",
      createdAt: nowIso,
      completedAt: nowIso,
    },
    {
      id: "task-cat",
      listId: "list-ideas",
      title: "Learn to draw a decent cat",
      notes: "Day 1: it looked like a potato with opinions.",
      done: false,
      dueDate: null,
      priority: "medium",
      createdAt: nowIso,
      completedAt: null,
    },
    {
      id: "task-roadtrip",
      listId: "list-ideas",
      title: "Plan a tiny weekend road trip",
      notes: "",
      done: false,
      dueDate: addDays(today, 3),
      priority: "low",
      createdAt: nowIso,
      completedAt: null,
    },
    {
      id: "task-sharpener",
      listId: "list-ideas",
      title: "Invent a better pencil sharpener",
      notes: "",
      done: false,
      dueDate: null,
      priority: "low",
      createdAt: nowIso,
      completedAt: null,
    },
  ];

  const makeEvent = (
    id: string,
    title: string,
    date: string,
    startTime: string,
    endTime: string,
    notes: string,
    color: string,
    reminderMinutes: number | null,
  ): CalendarEvent => ({
    id,
    title,
    date,
    startTime,
    endTime,
    notes,
    color,
    reminderMinutes,
    createdAt: nowIso,
  });

  const late = now.getHours() >= 21;
  const deepWork = late
    ? makeEvent(
        "evt-deep-work",
        "Slow start & strong coffee",
        tomorrow,
        "08:30",
        "09:15",
        "Ease into the day before the day eases into you.",
        "yellow",
        null,
      )
    : makeEvent(
        "evt-deep-work",
        "Deep work: sketch szn",
        today,
        `${pad2(now.getHours() + 1)}:00`,
        `${pad2(now.getHours() + 2)}:00`,
        "Phone in a drawer. Pencil in hand.",
        "yellow",
        null,
      );

  const events: CalendarEvent[] = [
    deepWork,
    makeEvent(
      "evt-team-sync",
      "Team sync — bring doodles",
      tomorrow,
      "10:00",
      "10:45",
      "Show the rough sketches. Polish comes later.",
      "sky",
      15,
    ),
    makeEvent(
      "evt-chai",
      "Chai + catch-up",
      tomorrow,
      "18:30",
      "19:30",
      "The good chai place, not the sad desk one.",
      "pink",
      10,
    ),
    makeEvent(
      "evt-run",
      "Morning run (allegedly)",
      addDays(today, 2),
      "08:00",
      "08:40",
      "Slow counts as a pace.",
      "mint",
      0,
    ),
    makeEvent(
      "evt-movie",
      "Movie night",
      addDays(today, 4),
      "19:30",
      "21:30",
      "You pick. I'll bring the snacks.",
      "lavender",
      30,
    ),
    makeEvent(
      "evt-stationery",
      "Stationery aisle raid",
      addDays(today, 6),
      "11:00",
      "12:00",
      "Strictly window shopping. Mostly.",
      "orange",
      null,
    ),
  ];

  const sheets: Sheet[] = [
    { id: "sheet-budget", name: "Monthly budget", emoji: "💸", color: "yellow", createdAt: nowIso },
    { id: "sheet-side", name: "Side hustle", emoji: "🪙", color: "mint", createdAt: nowIso },
  ];

  const makeEntry = (
    id: string,
    sheetId: string,
    date: string,
    description: string,
    category: string,
    kind: Entry["kind"],
    amount: number,
  ): Entry => ({
    id,
    sheetId,
    date,
    description,
    category,
    kind,
    amount,
    createdAt: nowIso,
  });

  const entries: Entry[] = [
    makeEntry("entry-salary", "sheet-budget", thisMonthDay(now, 1), "Monthly salary", "Salary", "income", 4200),
    makeEntry("entry-rent", "sheet-budget", thisMonthDay(now, 2), "Rent", "Housing", "expense", 1450),
    makeEntry("entry-groceries", "sheet-budget", thisMonthDay(now, 5), "Weekly grocery run", "Food", "expense", 86.4),
    makeEntry("entry-coffee", "sheet-budget", today, "Flat white + a suspiciously good cookie", "Food", "expense", 5.8),
    makeEntry("entry-transit", "sheet-budget", thisMonthDay(now, 8), "Metro card top-up", "Transport", "expense", 32),
    makeEntry("entry-streaming", "sheet-budget", thisMonthDay(now, 10), "Streaming subscription", "Subscriptions", "expense", 12.99),
    makeEntry("entry-freelance", "sheet-budget", thisMonthDay(now, 12), "Logo doodles for the bakery", "Freelance", "income", 350),
    makeEntry("entry-dinner", "sheet-budget", thisMonthDay(now, 14), "Dinner with pals", "Food", "expense", 48.2),
    makeEntry("entry-pens", "sheet-budget", thisMonthDay(now, 15), "Sticky notes & pens (essential)", "Shopping", "expense", 18.75),
    makeEntry("entry-phone", "sheet-budget", thisMonthDay(now, 16), "Phone plan", "Bills", "expense", 28),
    makeEntry("entry-side-logo", "sheet-side", thisMonthDay(now, 7), "Logo doodles for the bakery", "Freelance", "income", 180),
    makeEntry("entry-side-stickers", "sheet-side", thisMonthDay(now, 9), "Sticker samples", "Supplies", "expense", 22.5),
    makeEntry("entry-side-domain", "sheet-side", thisMonthDay(now, 11), "Domain renewal", "Bills", "expense", 14),
    makeEntry("entry-side-pets", "sheet-side", thisMonthDay(now, 15), "Pet portrait sketches (3)", "Freelance", "income", 95),
  ];

  return {
    version: 1,
    lists,
    tasks,
    events,
    sheets,
    entries,
    settings: { displayName: "friend", currency: "USD", notificationsEnabled: true },
  };
}

function loadBrowserState(): AppState {
  try {
    const raw = window.localStorage.getItem(BROWSER_KEY);
    if (raw) return JSON.parse(raw) as AppState;
  } catch {
    // fall through to a fresh demo desk
  }
  const state = browserDemoState();
  try {
    window.localStorage.setItem(BROWSER_KEY, JSON.stringify(state));
  } catch {
    // storage can be unavailable in private windows; preview still works in memory
  }
  return state;
}

function saveBrowserState(state: AppState): void {
  try {
    window.localStorage.setItem(BROWSER_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota / privacy failures in preview mode
  }
}

export async function loadState(): Promise<AppState> {
  if (!isTauri()) return loadBrowserState();
  return invoke<AppState>("load_state");
}

export async function saveState(state: AppState): Promise<void> {
  if (!isTauri()) {
    saveBrowserState(state);
    return;
  }
  await invoke("save_state", { state });
}

export async function resetDemo(): Promise<AppState> {
  if (!isTauri()) {
    const fresh = browserDemoState();
    saveBrowserState(fresh);
    return fresh;
  }
  return invoke<AppState>("reset_demo");
}

export async function testNotification(): Promise<void> {
  if (!isTauri()) {
    throw new Error("Desktop notifications are only available in the Mac app.");
  }
  await invoke("test_notification");
}

export async function getDataPath(): Promise<string> {
  if (!isTauri()) return "Browser preview (saved in localStorage)";
  return invoke<string>("get_data_path");
}

export async function openNotificationSettings(): Promise<void> {
  if (!isTauri()) {
    throw new Error("System Settings are only available in the Mac app.");
  }
  await invoke("open_notification_settings");
}
