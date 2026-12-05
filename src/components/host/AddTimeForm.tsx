"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/host/(app)/actions";
import { addTime } from "@/app/host/(app)/times/actions";

export function AddTimeForm({ programs, today, selected }: { programs: { id: string; title: string }[]; today: string; selected?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addTime, { error: null });
  const v = state.values ?? {};
  return (
    <form action={action} className="panel grid gap-4 p-5">
      <h2 className="text-lg font-extrabold">Add a time</h2>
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
      <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <label className="label" htmlFor="programId">
            Tour
          </label>
          <select className="inp" id="programId" name="programId" required defaultValue={(v.programId as string | undefined) ?? selected}>
            {programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="date">
            Day
          </label>
          <input className="inp" id="date" name="date" type="date" min={today} required defaultValue={v.date as string} />
        </div>
        <div>
          <label className="label" htmlFor="time">
            Starts at
          </label>
          <input className="inp" id="time" name="time" type="time" step={900} required defaultValue={v.time as string} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button className="btn" disabled={pending}>
          Add time
        </button>
        <span className="text-sm text-mute">We keep 30 minutes free between two of your times.</span>
      </div>
    </form>
  );
}
