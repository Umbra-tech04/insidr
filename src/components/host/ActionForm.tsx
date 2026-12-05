"use client";

import { startTransition, useActionState, useMemo, useState } from "react";
import type { FormState } from "@/app/host/(app)/actions";
import { FormFeedbackContext, useSendGuard, useSubmitter } from "@/components/ui/FormFeedback";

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
 * While sending, the form is marked aria-busy and the button that sent it shows that it is working. Nothing is disabled:
 * disabling the focused button would drop keyboard focus to <body>. A second submit is dropped in onSubmit instead.
 */
export function ActionForm({ action, className, maxFileBytes, fileTooBig, children }: Props) {
  const [state, dispatch, pending] = useActionState(action, { error: null });
  const [localError, setLocalError] = useState<string | null>(null);
  const [by, recordSubmitter] = useSubmitter();
  const error = localError ?? state.error;

  const startSend = useSendGuard(pending, state);

  // The result object changes identity each time a submit finishes: that is the SubmitButton's cue for "done".
  const feedback = useMemo(() => ({ pending, by, result: state, ok: !state.error }), [pending, by, state]);

  return (
    <form
      className={className}
      action={dispatch}
      aria-busy={pending || undefined}
      onSubmit={(e) => {
        e.preventDefault();
        const submitter = (e.nativeEvent as SubmitEvent).submitter;
        const data = new FormData(e.currentTarget, submitter);
        const big = maxFileBytes !== undefined && [...data.values()].some((v) => v instanceof File && v.size > maxFileBytes);
        if (big) {
          setLocalError(fileTooBig ?? "That file is too big.");
          return;
        }
        if (!startSend(submitter)) return;
        setLocalError(null);
        recordSubmitter(e);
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
        {children}
      </FormFeedbackContext>
    </form>
  );
}
