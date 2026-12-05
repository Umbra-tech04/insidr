"use client";

import { useActionState, useMemo } from "react";
import { Select } from "@/components/Select";
import type { FormState } from "@/app/host/(app)/actions";
import { addTime } from "@/app/host/(app)/times/actions";
import { FormFeedbackContext, useSubmitter } from "@/components/ui/FormFeedback";
import { SubmitButton } from "@/components/ui/SubmitButton";

type Props = { programs: { id: string; title: string }[]; today: string; selected?: string; /** Prefills the day, from a board column. */ day?: string };

export function AddTimeForm({ programs, today, selected, day }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(addTime, { error: null });
  const [by, recordSubmitter] = useSubmitter();
  // Checked by the server (overlaps, the past), so not optimistic: busy, then "Added" while the new time lands on the board.
  const feedback = useMemo(() => ({ pending, by, result: state, ok: !state.error }), [pending, by, state]);
  const v = state.values ?? {};
  return (
    <form id="add" action={action} onSubmit={recordSubmitter} aria-busy={pending || undefined} className="panel grid scroll-mt-24 gap-4 p-5">
      <h2 className="text-lg font-extrabold">Add a time</h2>
      {state.error && (
        <p className="note-bad enter" role="alert">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p className="note-ok enter" role="status">
          {state.ok}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <label className="label" htmlFor="programId">
            Tour
          </label>
          <Select
            id="programId"
            name="programId"
            defaultValue={(v.programId as string | undefined) ?? selected}
            options={programs.map((p) => ({ value: p.id, label: p.title }))}
          />
        </div>
        <div>
          <label className="label" htmlFor="date">
            Day
          </label>
          <input className="inp" id="date" name="date" type="date" min={today} required defaultValue={(v.date as string | undefined) || day} key={day} />
        </div>
        <div>
          <label className="label" htmlFor="time">
            Starts at
          </label>
          <input className="inp" id="time" name="time" type="time" step={900} required defaultValue={v.time as string} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <FormFeedbackContext value={feedback}>
          <SubmitButton busyLabel="Adding…" doneLabel="Added">
            Add time
          </SubmitButton>
        </FormFeedbackContext>
        <span className="text-sm text-mute">We keep 30 minutes free between two of your times.</span>
      </div>
    </form>
  );
}
