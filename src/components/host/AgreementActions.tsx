"use client";

import { useState } from "react";
import { settle } from "@/app/host/(app)/actions";
import { FormFeedbackContext } from "@/components/ui/FormFeedback";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { useToast } from "@/components/ui/Toast";
import { useHostForm } from "./useHostForm";

export function AgreementActions({ bookingId, name }: { bookingId: string; name: string }) {
  const toast = useToast();
  // Not optimistic: the server checks the booking can still be cancelled. On success the tour leaves this list,
  // so a toast says what happened; a failure stays inline, next to the button that is still there.
  const { state, feedback, formProps } = useHostForm(settle, () => toast.info(`Tour cancelled. ${name} gets an email.`));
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
        <FormFeedbackContext value={feedback}>
          <form {...formProps} className="enter flex flex-wrap items-center gap-x-3.5 gap-y-2.5 border-t border-dashed border-line pt-3">
            {id}
            <span className="font-semibold">Cancel this tour? {name} gets an email.</span>
            <SubmitButton busyLabel="Cancelling…">Yes, cancel</SubmitButton>
            <button type="button" className="btn-line" onClick={() => setConfirming(false)}>
              Keep it
            </button>
          </form>
        </FormFeedbackContext>
      )}
      {state.error && (
        <p className="note-bad enter" role="alert">
          {state.error}
        </p>
      )}
    </div>
  );
}
