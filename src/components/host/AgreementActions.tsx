"use client";

import { useActionState, useState } from "react";
import { settle, type FormState } from "@/app/host/(app)/actions";

export function AgreementActions({ bookingId, name }: { bookingId: string; name: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(settle, { error: null });
  const [confirming, setConfirming] = useState(false);
  const id = <input type="hidden" name="bookingId" value={bookingId} />;
  return (
    <div className="grid gap-3">
      <div>
        <button type="button" className="btn-line" aria-expanded={confirming} onClick={() => setConfirming(!confirming)}>
          Cancel tour
        </button>
      </div>
      {confirming && (
        <form action={action} className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5 border-t border-dashed border-line pt-3">
          {id}
          <span className="font-semibold">Cancel this tour? {name} gets an email.</span>
          <button className="btn" disabled={pending}>
            Yes, cancel
          </button>
          <button type="button" className="link cursor-pointer" onClick={() => setConfirming(false)}>
            Keep it
          </button>
        </form>
      )}
      {state.error && (
        <p className="note-bad" role="alert">
          {state.error}
        </p>
      )}
    </div>
  );
}
