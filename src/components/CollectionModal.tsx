import { useState, type FormEvent } from "react";
import { Check, Sparkles } from "lucide-react";

import { ACCENT_COLORS, LIST_EMOJIS, SHEET_EMOJIS, accent } from "../lib/accents";
import { CURRENCIES } from "../lib/format";
import Modal from "./Modal";

export interface CollectionDraft {
  id?: string;
  name: string;
  emoji: string;
  color: string;
  currency?: string;
}

interface CollectionModalProps {
  kind: "list" | "sheet";
  initial?: {
    id: string;
    name: string;
    emoji: string;
    color: string;
    currency?: string;
  };
  onSave: (draft: CollectionDraft) => string | null;
  onClose: () => void;
}

export default function CollectionModal({
  kind,
  initial,
  onSave,
  onClose,
}: CollectionModalProps) {
  const emojis = kind === "list" ? LIST_EMOJIS : SHEET_EMOJIS;
  const [name, setName] = useState(initial?.name ?? "");
  const [emoji, setEmoji] = useState(initial?.emoji ?? emojis[0]);
  const [color, setColor] = useState(accent(initial?.color));
  const [currency, setCurrency] = useState(initial?.currency ?? "USD");
  const [error, setError] = useState<string | null>(null);

  const editing = Boolean(initial);
  const noun = kind === "list" ? "list" : "sheet";
  const title = editing
    ? kind === "list"
      ? "Tweak this list"
      : "Tweak this sheet"
    : kind === "list"
      ? "Make a new list"
      : "Make a new sheet";

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      setError(`Give your ${noun} a name first.`);
      return;
    }
    const problem = onSave({
      id: initial?.id,
      name: name.trim(),
      emoji,
      color,
      currency,
    });
    if (problem) setError(problem);
  }

  return (
    <Modal
      title={title}
      eyebrow={kind === "list" ? "To-do lists" : "Ledger"}
      size="md"
      onClose={onClose}
    >
      <form className="form-stack" onSubmit={handleSubmit}>
        <div className={`collection-preview accent-${color}`}>
          <span className="collection-preview-emoji" aria-hidden="true">
            {emoji}
          </span>
          <span className="collection-preview-name">{name.trim() || `Untitled ${noun}`}</span>
          <Sparkles size={16} className="collection-preview-spark" aria-hidden="true" />
        </div>

        <label className="field">
          <span className="field-label">Name</span>
          <input
            className="input"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError(null);
            }}
            placeholder={kind === "list" ? "e.g. Weekend side quests" : "e.g. Trip to the hills"}
            maxLength={44}
            autoFocus
          />
        </label>

        <div className="field">
          <span className="field-label">Pick a doodle</span>
          <div className="emoji-grid" role="group" aria-label="Choose an emoji">
            {emojis.map((item) => (
              <button
                key={item}
                type="button"
                className={`emoji-choice${emoji === item ? " is-active" : ""}`}
                onClick={() => setEmoji(item)}
                aria-pressed={emoji === item}
                aria-label={`Emoji ${item}`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="field-label">Highlighter</span>
          <div className="color-row" role="group" aria-label="Choose a color">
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

        {kind === "sheet" ? (
          <label className="field">
            <span className="field-label">Sheet currency</span>
            <select
              className="input select"
              value={currency}
              onChange={(event) => setCurrency(event.target.value)}
            >
              {CURRENCIES.map((option) => (
                <option key={option.code} value={option.code}>
                  {option.code} — {option.label} ({option.symbol})
                </option>
              ))}
            </select>
            <p className="field-hint">
              Every row and total on this sheet uses this currency. Each sheet can
              use a different one.
            </p>
          </label>
        ) : null}

        {error ? <p className="form-error">{error}</p> : null}

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            {editing ? "Save changes" : `Create ${noun}`}
          </button>
        </div>
      </form>
    </Modal>
  );
}
