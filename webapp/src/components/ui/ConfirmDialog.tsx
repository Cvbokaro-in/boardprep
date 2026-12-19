"use client";

import { useEffect, useRef, type ReactNode } from "react";

/*
 * The one confirmation dialog for the app ("Delete this?", "Change role?", "Submit test?").
 * Same look in both themes, closes on Escape or a click outside (unless busy), and puts focus on
 * Cancel first so a stray Enter never confirms something destructive.
 */
export default function ConfirmDialog({
  title,
  children,
  confirmLabel,
  busyLabel,
  cancelLabel = "Cancel",
  tone = "primary",
  busy = false,
  error,
  onConfirm,
  onCancel,
}: {
  title: ReactNode;
  children?: ReactNode;
  confirmLabel: string;
  busyLabel?: string;
  cancelLabel?: string;
  tone?: "primary" | "danger";
  busy?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useRef(`cdlg-${Math.random().toString(36).slice(2, 8)}`).current;

  useEffect(() => {
    cancelRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onCancel]);

  return (
    <div className="modal-wrap cdlg-wrap" onMouseDown={(e) => e.target === e.currentTarget && !busy && onCancel()}>
      <div className={`card modal cdlg cdlg--${tone}`} role="alertdialog" aria-modal="true" aria-labelledby={titleId}>
        <h2 id={titleId} className="cdlg-title">{title}</h2>
        {children && <div className="cdlg-body">{children}</div>}
        {error && <p className="cdlg-error" role="alert">{error}</p>}
        <div className="cdlg-actions">
          <button ref={cancelRef} type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn ${tone === "danger" ? "cdlg-danger" : "btn-primary"}`}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? busyLabel ?? "Working..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
