"use client";

import { startTransition, useActionState, useState } from "react";
import type { FormState } from "@/app/host/(app)/actions";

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
 */
export function ActionForm({ action, className, maxFileBytes, fileTooBig, children }: Props) {
  const [state, dispatch, pending] = useActionState(action, { error: null });
  const [localError, setLocalError] = useState<string | null>(null);
  const error = localError ?? state.error;
  return (
    <form
      className={className}
      action={dispatch}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        const big = maxFileBytes !== undefined && [...data.values()].some((v) => v instanceof File && v.size > maxFileBytes);
        setLocalError(big ? (fileTooBig ?? "That file is too big.") : null);
        if (!big) startTransition(() => dispatch(data));
      }}
    >
      {error && (
        <p className="note-bad" role="alert">
          {error}
        </p>
      )}
      {state.ok && !error && (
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
