import { useState } from "react";
import {
  Bell,
  Check,
  CircleAlert,
  Database,
  ExternalLink,
  LoaderCircle,
  Trash2,
} from "lucide-react";

import * as api from "../lib/backend";
import type { Settings } from "../types";
import Modal from "./Modal";

interface SettingsModalProps {
  settings: Settings;
  dataPath: string;
  onUpdateSettings: (patch: Partial<Settings>) => void;
  onWipeData: () => void;
  onClose: () => void;
}

type TestStatus =
  | { state: "idle" }
  | { state: "sending" }
  | { state: "sent" }
  | { state: "error"; message: string };

export default function SettingsModal({
  settings,
  dataPath,
  onUpdateSettings,
  onWipeData,
  onClose,
}: SettingsModalProps) {
  const [testStatus, setTestStatus] = useState<TestStatus>({ state: "idle" });
  const [confirmingWipe, setConfirmingWipe] = useState(false);

  async function sendTest() {
    setTestStatus({ state: "sending" });
    try {
      await api.testNotification();
      setTestStatus({ state: "sent" });
    } catch (error) {
      setTestStatus({
        state: "error",
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  async function openSystemSettings() {
    try {
      await api.openNotificationSettings();
    } catch (error) {
      setTestStatus({
        state: "error",
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  async function toggleReminders() {
    const next = !settings.notificationsEnabled;
    if (!next) {
      onUpdateSettings({ notificationsEnabled: false });
      return;
    }
    try {
      const granted = await api.requestNotificationPermission();
      if (!granted) {
        setTestStatus({
          state: "error",
          message:
            "Notifications are blocked. Allow them in your system settings first.",
        });
        return;
      }
      onUpdateSettings({ notificationsEnabled: true });
    } catch (error) {
      setTestStatus({
        state: "error",
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return (
    <Modal title="Settings" eyebrow="Your pencil case" size="md" onClose={onClose}>
      <div className="settings-stack">
        <section className="settings-section">
          <h3 className="settings-heading">Who's holding the pencil?</h3>
          <div className="form-row">
            <label className="field">
              <span className="field-label">Your name</span>
              <input
                className="input"
                value={settings.displayName}
                onChange={(event) =>
                  onUpdateSettings({ displayName: event.target.value })
                }
                placeholder="friend"
                maxLength={28}
                autoFocus
              />
            </label>
          </div>
          <p className="field-hint">
            Used for greetings on the desk. Each ledger sheet has its own currency
            — pick it when you create or edit a sheet.
          </p>
        </section>

        <div className="settings-divider" />

        <section className="settings-section">
          <div className="settings-toggle-row">
            <div>
              <h3 className="settings-heading">
                <Bell size={19} strokeWidth={2.2} /> Reminders
              </h3>
              <p className="field-hint">
                Pencilcase checks every ten seconds and pops a notification when
                an event's reminder is due. On desktop, closing the window keeps
                it running in the tray while available; quitting pauses reminders.
                On Android, keep the app open (or recently active) for reminders.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.notificationsEnabled}
              aria-label="Reminders"
              className={`switch${settings.notificationsEnabled ? " is-on" : ""}`}
              onClick={() => void toggleReminders()}
            >
              <span />
            </button>
          </div>

          <div className="settings-button-row">
            <button
              type="button"
              className="btn btn-soft btn-small"
              onClick={() => void sendTest()}
              disabled={
                !settings.notificationsEnabled || testStatus.state === "sending"
              }
            >
              {testStatus.state === "sending" ? (
                <LoaderCircle size={15} className="spin" />
              ) : (
                <Bell size={15} />
              )}
              Send test notification
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-small"
              onClick={() => void openSystemSettings()}
            >
              <ExternalLink size={14} /> System notification settings
            </button>
          </div>

          {testStatus.state === "sent" ? (
            <p className="settings-test is-ok">
              <Check size={14} strokeWidth={3} /> Test sent — look in your
              notification area. The first notification may ask for permission and
              can take a few seconds to appear.
            </p>
          ) : null}
          {testStatus.state === "error" ? (
            <p className="settings-test is-error">
              <CircleAlert size={14} /> {testStatus.message}
            </p>
          ) : null}
          {!settings.notificationsEnabled ? (
            <p className="field-hint settings-warn">
              Reminders are paused. Flip the switch on to arm them again.
            </p>
          ) : null}
        </section>

        <div className="settings-divider" />

        <section className="settings-section">
          <h3 className="settings-heading">
            <Database size={18} strokeWidth={2.2} /> Your local stash
          </h3>
          <p className="field-hint">
            No accounts, no cloud, no telemetry. Lists, plans, sheets and
            conversions live in one readable JSON file on this device:
          </p>
          <code className="data-path">{dataPath || "Loading…"}</code>

          <div className="settings-data-actions">
            <button
              type="button"
              className="btn btn-danger-ghost btn-small"
              onClick={() => setConfirmingWipe(true)}
            >
              <Trash2 size={14} /> Erase all content
            </button>
          </div>

          {confirmingWipe ? (
            <div className="settings-confirm is-danger">
              <p>
                This erases every list, task, event, sheet, entry and conversion
                on this device. No backups, no undo. Your name and reminder
                preference stay put.
              </p>
              <div className="settings-confirm-actions">
                <button
                  type="button"
                  className="btn btn-ghost btn-small"
                  onClick={() => setConfirmingWipe(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-small"
                  onClick={() => {
                    setConfirmingWipe(false);
                    onWipeData();
                  }}
                >
                  <Trash2 size={14} /> Yes, erase everything
                </button>
              </div>
            </div>
          ) : null}
        </section>

        <div className="settings-divider" />

        <footer className="settings-about">
          <span className="settings-about-brand">Pencilcase 2.0</span>
          <span>Rust + React + graphite. Local-first on desktop and mobile.</span>
        </footer>
      </div>
    </Modal>
  );
}
