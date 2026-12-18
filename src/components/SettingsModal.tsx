import { useState } from "react";
import {
  Bell,
  Check,
  CircleAlert,
  Database,
  ExternalLink,
  LoaderCircle,
  RotateCcw,
  Trash2,
} from "lucide-react";

import * as api from "../lib/backend";
import { CURRENCIES } from "../lib/format";
import type { Settings } from "../types";
import Modal from "./Modal";

interface SettingsModalProps {
  settings: Settings;
  dataPath: string;
  onUpdateSettings: (patch: Partial<Settings>) => void;
  onResetDemo: () => Promise<void>;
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
  onResetDemo,
  onWipeData,
  onClose,
}: SettingsModalProps) {
  const [testStatus, setTestStatus] = useState<TestStatus>({ state: "idle" });
  const [confirming, setConfirming] = useState<"reset" | "wipe" | null>(null);
  const [resetBusy, setResetBusy] = useState(false);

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

  async function confirmReset() {
    setResetBusy(true);
    try {
      await onResetDemo();
    } finally {
      setResetBusy(false);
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
            <label className="field">
              <span className="field-label">Currency</span>
              <select
                className="input select"
                value={settings.currency}
                onChange={(event) =>
                  onUpdateSettings({ currency: event.target.value })
                }
              >
                {CURRENCIES.map((currency) => (
                  <option key={currency.code} value={currency.code}>
                    {currency.code} — {currency.label} ({currency.symbol})
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="field-hint">
            Used for greetings on the desk and every amount in the ledger.
          </p>
        </section>

        <div className="settings-divider" />

        <section className="settings-section">
          <div className="settings-toggle-row">
            <div>
              <h3 className="settings-heading">
                <Bell size={19} strokeWidth={2.2} /> Desktop reminders
              </h3>
              <p className="field-hint">
                Pencilcase checks every ten seconds and pops a macOS notification
                when an event's reminder is due. Close the window and it naps in
                the Dock or menu bar — quitting pauses reminders.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.notificationsEnabled}
              aria-label="Desktop reminders"
              className={`switch${settings.notificationsEnabled ? " is-on" : ""}`}
              onClick={() =>
                onUpdateSettings({
                  notificationsEnabled: !settings.notificationsEnabled,
                })
              }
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
              <ExternalLink size={14} /> macOS notification settings
            </button>
          </div>

          {testStatus.state === "sent" ? (
            <p className="settings-test is-ok">
              <Check size={14} strokeWidth={3} /> Test sent — look in the top-right
              corner. First time? macOS may ask permission, and the banner can take
              a few seconds.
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
            No accounts, no cloud, no telemetry. Lists, plans and sheets live in
            one readable JSON file on this Mac:
          </p>
          <code className="data-path">{dataPath || "Loading…"}</code>

          <div className="settings-data-actions">
            <button
              type="button"
              className="btn btn-ghost btn-small"
              onClick={() => setConfirming("reset")}
            >
              <RotateCcw size={14} /> Load sample desk
            </button>
            <button
              type="button"
              className="btn btn-danger-ghost btn-small"
              onClick={() => setConfirming("wipe")}
            >
              <Trash2 size={14} /> Erase all content
            </button>
          </div>

          {confirming === "reset" ? (
            <div className="settings-confirm">
              <p>
                This replaces your lists, plans and sheets with the demo desk.
                Your name and currency stay put.
              </p>
              <div className="settings-confirm-actions">
                <button
                  type="button"
                  className="btn btn-ghost btn-small"
                  onClick={() => setConfirming(null)}
                  disabled={resetBusy}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-small"
                  onClick={() => void confirmReset()}
                  disabled={resetBusy}
                >
                  {resetBusy ? <LoaderCircle size={14} className="spin" /> : null}
                  Yes, load sample desk
                </button>
              </div>
            </div>
          ) : null}

          {confirming === "wipe" ? (
            <div className="settings-confirm is-danger">
              <p>
                This erases every list, task, event and sheet on this Mac. No
                backups, no undo.
              </p>
              <div className="settings-confirm-actions">
                <button
                  type="button"
                  className="btn btn-ghost btn-small"
                  onClick={() => setConfirming(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-small"
                  onClick={() => {
                    setConfirming(null);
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
          <span className="settings-about-brand">Pencilcase 1.0</span>
          <span>Rust + React + graphite. Made for this Mac.</span>
        </footer>
      </div>
    </Modal>
  );
}
