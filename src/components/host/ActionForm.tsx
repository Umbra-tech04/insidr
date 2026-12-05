"use client";

import { startTransition, useActionState } from "react";
import type { FormState } from "@/app/host/(app)/actions";

type Props = {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  className?: string;
  children: React.ReactNode;
};

/**
 * A form for a Server Action that keeps what was typed when the action returns an error.
 * It submits through onSubmit instead of <form action>, because React clears a form after a form action.
 */
export function ActionForm({ action, className, children }: Props) {
  const [state, dispatch, pending] = useActionState(action, { error: null });
  return (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => dispatch(data));
      }}
    >
      {state.error && (
        <p className="note-bad" role="alert">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p className="note-ok" role="status">
          {state.ok}
        </p>
      )}
      <fieldset disabled={pending} className="contents">
        {children}
      </fieldset>
    </form>
  );
}
