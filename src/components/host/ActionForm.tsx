"use client";

import { startTransition, useActionState, useEffect, useMemo, useRef, useState } from "react";
import type { FormState } from "@/app/host/(app)/actions";
import { FormFeedbackContext, useSubmitter } from "@/components/ui/FormFeedback";

type Props = {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  className?: string;
  /** Files above this size are stopped in the browser: the server would reject the request before the action runs. */
  maxFileBytes?: number;
  fileTooBig?: string;
  children: React.ReactNode;
};

/**
 * A form for a Server Action that keeps what was typed when the action returns an error.
 * action= keeps it a POST before hydration; once hydrated, onSubmit takes over because React clears a form after a form action.
 * While sending, the fieldset is disabled so nothing is sent twice, but the form is marked aria-busy so the CSS keeps it
 * at full strength (busy is not disabled), and the button that sent it shows that it is working.
 */
export function ActionForm({ action, className, maxFileBytes, fileTooBig, children }: Props) {
  const [state, dispatch, pending] = useActionState(action, { error: null });
  const [localError, setLocalError] = useState<string | null>(null);
  const [by, recordSubmitter] = useSubmitter();
  const error = localError ?? state.error;

  // A plain <button> that sent the form gets data-sending (a sweeping bar in CSS); a SubmitButton shows its own spinner.
  // `sent` also drops a second submit fired before the pending render has disabled the fieldset.
  const sent = useRef<{ submitter: HTMLElement | null; started: boolean; before: FormState } | null>(null);
  useEffect(() => {
    const s = sent.current;
    if (!s) return;
    if (pending) {
      s.started = true;
    } else if (s.started || state !== s.before) {
      s.submitter?.removeAttribute("data-sending");
      sent.current = null;
    }
  }, [pending, state]);

  // The result object changes identity each time a submit finishes: that is the SubmitButton's cue for "done".
  const feedback = useMemo(() => ({ pending, by, result: state, ok: !state.error }), [pending, by, state]);

  return (
    <form
      className={className}
      action={dispatch}
      aria-busy={pending || undefined}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending || sent.current) return;
        const submitter = recordSubmitter(e);
        const data = new FormData(e.currentTarget, submitter);
        const big = maxFileBytes !== undefined && [...data.values()].some((v) => v instanceof File && v.size > maxFileBytes);
        setLocalError(big ? (fileTooBig ?? "That file is too big.") : null);
        if (big) return;
        if (submitter && !submitter.hasAttribute("data-submit-id")) submitter.setAttribute("data-sending", "");
        sent.current = { submitter, started: false, before: state };
        startTransition(() => dispatch(data));
      }}
    >
      {error && (
        <p className="note-bad enter" role="alert">
          {error}
        </p>
      )}
      {state.ok && !error && (
        <p className="note-ok enter" role="status">
          {state.ok}
        </p>
      )}
      <FormFeedbackContext value={feedback}>
        <fieldset disabled={pending} className="contents">
          {children}
        </fieldset>
      </FormFeedbackContext>
    </form>
  );
}
