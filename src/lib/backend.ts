import { invoke } from "@tauri-apps/api/core";
import {
  isPermissionGranted,
  requestPermission,
} from "@tauri-apps/plugin-notification";

import type {
  AppState,
  CalendarEvent,
  Recurrence,
  Sheet,
} from "../types";

export function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

const BROWSER_KEY = "pencilcase.browser.state.v1";

export function emptyState(): AppState {
  return {
    version: 2,
    lists: [],
    tasks: [],
    events: [],
    sheets: [],
    entries: [],
    conversions: [],
    settings: { displayName: "friend", notificationsEnabled: true },
  };
}

interface LegacySheet extends Omit<Sheet, "currency"> {
  currency?: string;
}

interface LegacyEvent extends Omit<CalendarEvent, "recurrence"> {
  recurrence?: Recurrence;
}

interface LegacySettings {
  displayName?: string;
  currency?: string;
  notificationsEnabled?: boolean;
}

interface LegacyBrowserState
  extends Partial<Omit<AppState, "settings" | "sheets" | "events">> {
  settings?: LegacySettings;
  sheets?: LegacySheet[];
  events?: LegacyEvent[];
}

function migrateBrowserState(raw: unknown): AppState {
  const parsed: LegacyBrowserState =
    raw && typeof raw === "object" ? (raw as LegacyBrowserState) : {};
  const legacyCurrency = parsed.settings?.currency?.trim() || "USD";

  const sheets: Sheet[] = (parsed.sheets ?? []).map((sheet) => ({
    id: sheet.id ?? "",
    name: sheet.name ?? "Sheet",
    emoji: sheet.emoji ?? "📒",
    color: sheet.color ?? "mint",
    currency: sheet.currency?.trim() || legacyCurrency,
    createdAt: sheet.createdAt ?? "",
  }));

  const events: CalendarEvent[] = (parsed.events ?? []).map((event) => ({
    id: event.id ?? "",
    title: event.title ?? "",
    date: event.date ?? "",
    startTime: event.startTime ?? "09:00",
    endTime: event.endTime ?? null,
    notes: event.notes ?? "",
    color: event.color ?? "yellow",
    reminderMinutes: event.reminderMinutes ?? null,
    recurrence: event.recurrence ?? "none",
    createdAt: event.createdAt ?? "",
  }));

  return {
    version: 2,
    lists: parsed.lists ?? [],
    tasks: parsed.tasks ?? [],
    events,
    sheets,
    entries: parsed.entries ?? [],
    conversions: parsed.conversions ?? [],
    settings: {
      displayName: parsed.settings?.displayName?.trim() || "friend",
      notificationsEnabled: parsed.settings?.notificationsEnabled ?? true,
    },
  };
}

function loadBrowserState(): AppState {
  try {
    const raw = window.localStorage.getItem(BROWSER_KEY);
    if (raw) return migrateBrowserState(JSON.parse(raw));
  } catch {
    // fall through to a fresh, empty desk
  }
  const state = emptyState();
  saveBrowserState(state);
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
  const state = await invoke<AppState>("load_state");
  if (state.settings.notificationsEnabled) {
    requestNotificationPermission().catch(() => {
      // Permission can be requested again from Settings.
    });
  }
  return state;
}

export async function saveState(state: AppState): Promise<void> {
  if (!isTauri()) {
    saveBrowserState(state);
    return;
  }
  await invoke("save_state", { state });
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!isTauri()) return true;
  if (await isPermissionGranted()) return true;
  return (await requestPermission()) === "granted";
}

export async function testNotification(): Promise<void> {
  if (!isTauri()) {
    throw new Error("Notifications are only available in the Pencilcase app.");
  }
  const granted = await requestNotificationPermission();
  if (!granted) {
    throw new Error(
      "Notifications are blocked. Allow them in your system settings and try again.",
    );
  }
  await invoke("test_notification");
}

export async function getDataPath(): Promise<string> {
  if (!isTauri()) return "Browser preview (saved in localStorage)";
  return invoke<string>("get_data_path");
}

export async function openNotificationSettings(): Promise<void> {
  if (!isTauri()) {
    throw new Error("System notification settings are only available in the Pencilcase app.");
  }
  await invoke("open_notification_settings");
}
