"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/app/b/[token]/actions";

/** A form for one booking step (already bound to the token): shows the error sentence above it. */
export function ActionForm({
  action,
  children,
  className = "",
}: {
  action: (prev: ActionState, form: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, { error: null });
  return (
    <form action={formAction} className={`grid gap-3 ${className}`}>
      {state.error && (
        <p className="note-bad" role="alert">
          {state.error}
        </p>
      )}
      {children}
    </form>
  );
}

/** Disabled while its form is being sent. */
export function Submit({ children, className = "btn" }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending}>
      {children}
    </button>
  );
}
