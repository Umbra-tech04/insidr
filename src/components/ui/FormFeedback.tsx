"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";

/**
 * What an ActionForm tells the SubmitButtons inside it. The ActionForms send through onSubmit, which
 * useFormStatus does not see, so the form itself says when it is pending, which button sent it, and how it ended.
 */
export type FormFeedback = {
  pending: boolean;
  /** The data-submit-id of the SubmitButton that sent the form, or null for any other submitter. */
  by: string | null;
  /** The latest result object; a new identity means a submit has just finished. */
  result: unknown;
  /** Whether that latest result was a success (no error). */
  ok: boolean;
};

export const FormFeedbackContext = createContext<FormFeedback | null>(null);
export const useFormFeedback = () => useContext(FormFeedbackContext);

/** Remembers which SubmitButton sent the form, read from the submit event's submitter. */
export function useSubmitter() {
  const [by, setBy] = useState<string | null>(null);
  const record = (e: React.FormEvent<HTMLFormElement>) => {
    const submitter = (e.nativeEvent as SubmitEvent).submitter;
    setBy(submitter?.getAttribute("data-submit-id") ?? null);
    return submitter;
  };
  return [by, record] as const;
}

/**
 * The double-submit guard of a form that sends through onSubmit + startTransition. `start(submitter)` returns false
 * while a send is in flight. It is set synchronously, so it also drops a second submit in the same tick, before the
 * pending render (plain buttons and Enter in a field included: both go through onSubmit). Nothing gets disabled, so
 * keyboard focus stays on the button. A plain button that sent the form gets data-sending (a sweeping bar in CSS; a
 * SubmitButton shows its own spinner). Both are released once the send has finished: pending went true then false,
 * or a new result arrived.
 */
export function useSendGuard(pending: boolean, result: unknown) {
  const sent = useRef<{ submitter: HTMLElement | null; started: boolean; before: unknown } | null>(null);
  useEffect(() => {
    const s = sent.current;
    if (!s) return;
    if (pending) {
      s.started = true;
    } else if (s.started || result !== s.before) {
      s.submitter?.removeAttribute("data-sending");
      sent.current = null;
    }
  }, [pending, result]);

  return (submitter: HTMLElement | null) => {
    if (pending || sent.current) return false;
    if (submitter && !submitter.hasAttribute("data-submit-id")) submitter.setAttribute("data-sending", "");
    sent.current = { submitter, started: false, before: result };
    return true;
  };
}
