"use client";

import { useActionState, useState } from "react";
import { reportGuestNoShow, type FormState } from "@/app/host/(app)/actions";
import { SubmitButton } from "@/components/ui/SubmitButton";

/**
 * "Guest did not show up", with an inline step to confirm it before anything is sent. Not optimistic: the server
 * checks the report window. On success the row shows the "Guest did not show up" badge itself, so no toast.
 */
export function NoShowButton({ bookingId, name }: { bookingId: string; name: string }) {
  const [state, action] = useActionState<FormState, FormData>(reportGuestNoShow, { error: null });
  const [confirming, setConfirming] = useState(false);
  return (
    <div className="grid gap-2">
      {confirming ? (
        <form action={action} className="enter flex flex-wrap items-center gap-2">
          <input type="hidden" name="bookingId" value={bookingId} />
          <span className="text-sm font-semibold">Report that {name} did not come? They get an email.</span>
          <SubmitButton className="btn px-3 py-1.5 text-sm" busyLabel="Reporting…">
            Report
          </SubmitButton>
          <button type="button" className="btn-line px-3 py-1.5 text-sm" onClick={() => setConfirming(false)}>
            Keep
          </button>
        </form>
      ) : (
        <div>
          <button type="button" className="btn-line px-3 py-1.5 text-sm" onClick={() => setConfirming(true)}>
            Guest did not show up
          </button>
        </div>
      )}
      {state.error && (
        <p className="note-bad enter" role="alert">
          {state.error}
        </p>
      )}
    </div>
  );
}
