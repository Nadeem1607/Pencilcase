import {
  CalendarDays,
  Check,
  CircleAlert,
  LayoutGrid,
  ListTodo,
  LoaderCircle,
  Plus,
  Settings,
  Wallet,
} from "lucide-react";

import appIcon from "../assets/app-icon.png";
import type { SaveState, Task, TodoList, View } from "../types";
import { TipPencil } from "./PencilDoodles";

interface SidebarProps {
  view: View;
  onNavigate: (view: View) => void;
  lists: TodoList[];
  tasks: Task[];
  activeListId: string;
  onSelectList: (listId: string) => void;
  onAddList: () => void;
  onOpenSettings: () => void;
  notificationsEnabled: boolean;
  saveState: SaveState;
}

const NAV_ITEMS = [
  { id: "desk", label: "Desk", icon: LayoutGrid, key: "⌘1" },
  { id: "lists", label: "Lists", icon: ListTodo, key: "⌘2" },
  { id: "calendar", label: "Calendar", icon: CalendarDays, key: "⌘3" },
  { id: "ledger", label: "Ledger", icon: Wallet, key: "⌘4" },
] as const;

export default function Sidebar({
  view,
  onNavigate,
  lists,
  tasks,
  activeListId,
  onSelectList,
  onAddList,
  onOpenSettings,
  notificationsEnabled,
  saveState,
}: SidebarProps) {
  const openTaskCount = tasks.filter((task) => !task.done).length;

  return (
    <aside className="sidebar">
      <div className="brand" data-tauri-drag-region>
        <img className="brand-mark" src={appIcon} alt="" draggable={false} />
        <div className="brand-copy" data-tauri-drag-region>
          <div className="brand-name">Pencilcase</div>
          <div className="brand-tag">plans, scribbles &amp; pennies</div>
        </div>
      </div>

      <nav className="side-nav" aria-label="Main">
        <div className="side-label">Studio</div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-item${active ? " is-active" : ""}`}
              onClick={() => onNavigate(item.id)}
              title={`${item.label} (${item.key})`}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={19} strokeWidth={2.2} />
              <span className="nav-item-label">{item.label}</span>
              {item.id === "lists" && openTaskCount > 0 ? (
                <span className="nav-badge">{openTaskCount}</span>
              ) : null}
            </button>
          );
        })}
      </nav>

      <div className="side-lists">
        <div className="side-heading">
          <span>My lists</span>
          <button
            type="button"
            className="side-add"
            onClick={onAddList}
            title="Make a new list"
            aria-label="Make a new list"
          >
            <Plus size={16} strokeWidth={2.6} />
          </button>
        </div>
        <div className="side-list-scroll">
          {lists.map((list) => {
            const count = tasks.filter(
              (task) => task.listId === list.id && !task.done,
            ).length;
            const active = view === "lists" && list.id === activeListId;
            return (
              <button
                key={list.id}
                type="button"
                className={`side-list${active ? " is-active" : ""}`}
                onClick={() => onSelectList(list.id)}
                title={list.name}
              >
                <span className={`side-list-dot accent-${list.color}`} aria-hidden="true" />
                <span className="side-list-emoji" aria-hidden="true">
                  {list.emoji}
                </span>
                <span className="side-list-name">{list.name}</span>
                <span className="side-list-count">{count}</span>
              </button>
            );
          })}
          {lists.length === 0 ? (
            <p className="side-empty">No lists yet. Scribble one down!</p>
          ) : null}
        </div>
      </div>

      <div className="sidebar-footer">
        <div className={`reminder-card${notificationsEnabled ? " is-on" : " is-off"}`}>
          <TipPencil className="reminder-pencil" />
          <div className="reminder-copy">
            <div className="reminder-line">
              <span className="pulse-dot" aria-hidden="true" />
              {notificationsEnabled ? "Reminders are ticking" : "Reminders paused"}
            </div>
            <p>
              {notificationsEnabled
                ? "Close the window — I keep watch from the Dock."
                : "Flip them back on in Settings."}
            </p>
          </div>
        </div>

        <div className="sidebar-bottom">
          <button type="button" className="settings-btn" onClick={onOpenSettings}>
            <Settings size={17} strokeWidth={2.2} />
            Settings
          </button>
          <span className={`save-state is-${saveState}`} title="Everything stays on this Mac">
            {saveState === "saving" ? (
              <>
                <LoaderCircle size={12} className="spin" /> Saving…
              </>
            ) : saveState === "error" ? (
              <>
                <CircleAlert size={12} /> Save hiccup
              </>
            ) : saveState === "saved" ? (
              <>
                <Check size={13} strokeWidth={3} /> Saved locally
              </>
            ) : (
              <>
                <Check size={13} strokeWidth={3} /> Local only
              </>
            )}
          </span>
        </div>
      </div>
    </aside>
  );
}
