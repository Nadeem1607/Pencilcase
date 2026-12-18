import { CircleAlert, Trash2 } from "lucide-react";

import Modal from "./Modal";

interface ConfirmModalProps {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "danger" | "normal";
  onConfirm: () => void;
  onClose: () => void;
}

export default function ConfirmModal({
  title,
  message,
  confirmLabel,
  cancelLabel = "Never mind",
  tone = "danger",
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  return (
    <Modal title={title} eyebrow="Just checking" size="sm" onClose={onClose}>
      <div className={`confirm-body is-${tone}`}>
        <div className="confirm-icon" aria-hidden="true">
          {tone === "danger" ? <Trash2 size={24} /> : <CircleAlert size={24} />}
        </div>
        <p>{message}</p>
      </div>
      <div className="modal-actions">
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          {cancelLabel}
        </button>
        <button
          type="button"
          className={`btn ${tone === "danger" ? "btn-danger" : "btn-primary"}`}
          onClick={() => {
            onConfirm();
            onClose();
          }}
          autoFocus
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
