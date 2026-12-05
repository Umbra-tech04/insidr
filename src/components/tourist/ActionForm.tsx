"use client";

import { startTransition, useActionState, useMemo } from "react";
import type { ActionState } from "@/app/b/[token]/actions";
import { FormFeedbackContext, useSendGuard, useSubmitter } from "@/components/ui/FormFeedback";
import { SubmitButton } from "@/components/ui/SubmitButton";

/**
 * A form for one booking step (already bound to the token): shows the error sentence above it.
 * action= keeps it a POST before hydration; once hydrated, onSubmit sends it instead, because React clears a form after
 * a form action, and the review must keep its stars and words when the action answers with an error.
 */
export function ActionForm({
  action,
  children,
  className = "",
}: {
  action: (prev: ActionState, form: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, { error: null });
  const [by, recordSubmitter] = useSubmitter();
  const startSend = useSendGuard(pending, state);
  // A finished submit without an error is a success: the SubmitButton that sent it flashes "done".
  const feedback = useMemo(() => ({ pending, by, result: state, ok: !state.error }), [pending, by, state]);
  return (
    <form
      action={formAction}
      className={`grid gap-3 ${className}`}
      aria-busy={pending || undefined}
      onSubmit={(e) => {
        e.preventDefault();
        if (!startSend((e.nativeEvent as SubmitEvent).submitter)) return;
        const submitter = recordSubmitter(e);
        const data = new FormData(e.currentTarget, submitter);
        startTransition(() => formAction(data));
      }}
    >
      {state.error && (
        <p className="note-bad enter" role="alert">
          {state.error}
        </p>
      )}
      <FormFeedbackContext value={feedback}>{children}</FormFeedbackContext>
    </form>
  );
}

/** The form's submit button: busy with a spinner while sending, a short check after it succeeded (see SubmitButton). */
export function Submit({
  children,
  className = "btn",
  busyLabel,
  doneLabel,
}: {
  children: React.ReactNode;
  className?: string;
  busyLabel?: React.ReactNode;
  doneLabel?: React.ReactNode;
}) {
  return (
    <SubmitButton className={className} busyLabel={busyLabel} doneLabel={doneLabel}>
      {children}
    </SubmitButton>
  );
}
