"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { useFormFeedback } from "./FormFeedback";
import { DoneCheck, Spinner } from "./icons";

const DONE_MS = 1200;

type Props = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "type"> & {
  /** Shown next to the spinner while the form is sending, e.g. "Saving…". Defaults to the children. */
  busyLabel?: React.ReactNode;
  /** Shown next to a check for 1.2s after the form succeeded, e.g. "Saved". Defaults to the children. */
  doneLabel?: React.ReactNode;
};

/**
 * The submit button of a form that always answers: pressed on touch (CSS), busy with a spinner while the form
 * is sending, and a short "done" check after a successful submit (inside an ActionForm, which reports the result).
 * The width is held at its resting size while busy or done, so "Save" turning into "Saving…" does not shove its
 * neighbours. Extra clicks while sending are ignored. Before hydration it is a plain submit button.
 */
export function SubmitButton({ className = "btn", busyLabel, doneLabel, children, onClick, ...rest }: Props) {
  const status = useFormStatus();
  const feedback = useFormFeedback();
  const id = useId();
  // Inside an ActionForm only the button that sent the form turns busy; elsewhere useFormStatus cannot tell.
  const mine = feedback ? feedback.by === id : true;
  const pending = feedback ? feedback.pending : status.pending;
  const busy = pending && mine;

  // A new result from the form starts the done flash, adjusted during render (no effect, no extra paint).
  const [seen, setSeen] = useState(feedback?.result);
  const [done, setDone] = useState(false);
  if (feedback && feedback.result !== seen) {
    setSeen(feedback.result);
    if (feedback.ok && mine) setDone(true);
  }
  // A new submit ends the flash at once: a stale "Saved" must not stand next to the next result (say, an error).
  if (pending && done) setDone(false);
  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => setDone(false), DONE_MS);
    return () => window.clearTimeout(timer);
  }, [done]);

  // The width lock is written to the element directly: a state update for it would cost a second render.
  const ref = useRef<HTMLButtonElement>(null);
  const restWidth = useRef(0);
  const held = busy || done;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (held) {
      if (!el.style.minWidth && restWidth.current) el.style.minWidth = `${restWidth.current}px`;
    } else {
      el.style.minWidth = "";
      restWidth.current = el.offsetWidth;
    }
  }, [held]);

  return (
    <button
      ref={ref}
      type="submit"
      className={className}
      data-submit-id={id}
      aria-busy={busy || undefined}
      // Not `disabled`: that would fade it and drop keyboard focus. A click while sending is simply not a submit.
      aria-disabled={pending || undefined}
      onClick={(e) => {
        if (pending) {
          e.preventDefault();
          return;
        }
        // Measured at the press, before the label changes: the freshest resting width.
        restWidth.current = e.currentTarget.offsetWidth;
        onClick?.(e);
      }}
      {...rest}
    >
      {busy ? (
        <>
          <Spinner />
          {busyLabel ?? children}
        </>
      ) : done ? (
        <>
          <DoneCheck />
          {doneLabel ?? children}
        </>
      ) : (
        children
      )}
    </button>
  );
}
