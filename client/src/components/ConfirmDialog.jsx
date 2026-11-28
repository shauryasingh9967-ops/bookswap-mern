import { useState } from 'react';
import Modal from './Modal';

// Confirmation before destructive actions (delete). `onConfirm` may be async.
export default function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', onConfirm, onCancel }) {
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    setBusy(true);
    try { await onConfirm(); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} onClose={busy ? () => {} : onCancel} title={title} labelledBy="confirm-title">
      <p>{message}</p>
      <div className="modal-actions">
        <button className="btn btn-ghost" onClick={onCancel} disabled={busy}>Cancel</button>
        <button className="btn btn-danger" onClick={confirm} disabled={busy}>{busy ? <span className="spinner" /> : confirmLabel}</button>
      </div>
    </Modal>
  );
}
