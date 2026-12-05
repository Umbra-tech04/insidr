"use client";

import { useActionState } from "react";
import { logIn, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(logIn, { error: null, email: "" });
  return (
    <form action={action} className="grid gap-4">
      {state.error && (
        <p className="note-bad" role="alert">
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
      <button className="btn" disabled={pending}>
        {pending ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}
