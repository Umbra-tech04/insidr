"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

type Tone = "ok" | "info" | "bad";
type Toast = { id: number; tone: Tone; message: React.ReactNode; retry?: () => void; leaving: boolean };
export type ToastApi = {
  success: (message: React.ReactNode) => void;
  info: (message: React.ReactNode) => void;
  /** Errors stay until dismissed. `retry` adds a "Try again" button that dismisses the toast and runs it. */
  error: (message: React.ReactNode, options?: { retry?: () => void }) => void;
};

const MAX = 3; // a fourth pushes out the oldest
const STAY_MS = 4000; // success and info leave on their own; errors stay
const LEAVE_MS = 150; // the fade out (--t-fast)

const noop = () => undefined;
const ToastContext = createContext<ToastApi>({ success: noop, info: noop, error: noop });

/**
 * Toasts for outcomes the screen does not show itself (the control is gone, or the change happened elsewhere).
 * If the screen already shows the change, or the control is still there to carry an inline error, do not toast.
 */
export const useToast = () => useContext(ToastContext);

/** Mounted once in the root layout, so a toast raised just before a navigation survives it. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((all) => all.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    window.setTimeout(() => setToasts((all) => all.filter((t) => t.id !== id)), LEAVE_MS);
  }, []);

  const api = useMemo<ToastApi>(() => {
    const push = (tone: Tone, message: React.ReactNode, retry?: () => void) => {
      const id = nextId.current++;
      setToasts((all) => [...all, { id, tone, message, retry, leaving: false }].slice(-MAX));
    };
    return {
      success: (message) => push("ok", message),
      info: (message) => push("info", message),
      error: (message, options) => push("bad", message, options?.retry),
    };
  }, []);

  return (
    <ToastContext.Provider value={api}>
      {children}
      {/* The live region is always in the DOM: it must exist before its content changes to be announced. It only
          becomes a named landmark while it holds toasts, so landmark navigation never lands on an empty one. */}
      <div
        className="toast-region"
        aria-live="polite"
        role={toasts.length ? "region" : undefined}
        aria-label={toasts.length ? "Notifications" : undefined}
      >
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: number) => void }) {
  const [paused, setPaused] = useState(false);
  const sticky = toast.tone === "bad";

  // A pointer resting on the toast, or focus inside it, holds it on screen; leaving restarts the full time.
  useEffect(() => {
    if (sticky || paused || toast.leaving) return;
    const timer = window.setTimeout(() => onDismiss(toast.id), STAY_MS);
    return () => window.clearTimeout(timer);
  }, [sticky, paused, toast.leaving, toast.id, onDismiss]);

  return (
    <div
      className={`toast toast-${toast.tone}${toast.leaving ? " toast-leaving" : ""}`}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="toast-text">
        <span>{toast.message}</span>
        {toast.retry && (
          <button
            type="button"
            className="toast-action"
            onClick={() => {
              onDismiss(toast.id);
              toast.retry?.();
            }}
          >
            Try again
          </button>
        )}
      </div>
      <button type="button" className="toast-close" aria-label="Dismiss" onClick={() => onDismiss(toast.id)}>
        ×
      </button>
    </div>
  );
}
