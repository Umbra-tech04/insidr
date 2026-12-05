"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { logIn, type LoginState } from "./actions";

export function LoginForm() {
  // Checked by the server, then it moves on to the dashboard: busy until then, no "done" state.
  const [state, action] = useActionState<LoginState, FormData>(logIn, { error: null, email: "" });
  return (
    <form action={action} className="grid gap-4">
      {state.error && (
        <p className="note-bad enter" role="alert">
          {state.error}
        </p>
      )}
      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input className="inp" id="email" name="email" type="email" autoComplete="email" required defaultValue={state.email} />
      </div>
      <div>
        <label className="label" htmlFor="password">
          Password
        </label>
        <input className="inp" id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      <SubmitButton busyLabel="Logging in…">Log in</SubmitButton>
    </form>
  );
}
