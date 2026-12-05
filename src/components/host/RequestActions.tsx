"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { respond, type FormState } from "@/app/host/(app)/actions";

type Props = {
  bookingId: string;
  name: string;
  /** Other times of the same tour with room for this group. */
  otherTimes: { id: string; label: string }[];
  /** What the host already offered; set while the request is COUNTER_OFFERED. */
  suggested: string | null;
};

export function RequestActions({ bookingId, name, otherTimes, suggested }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(respond, { error: null });
  const [open, setOpen] = useState<"suggest" | "decline" | null>(null);
  const toggle = (panel: "suggest" | "decline") => setOpen(open === panel ? null : panel);
  const fields = (kind: string) => (
    <>
      <input type="hidden" name="bookingId" value={bookingId} />
      <input type="hidden" name="kind" value={kind} />
    </>
  );
  const error = state.error && (
    <p className="note-bad" role="alert">
      {state.error}
    </p>
  );

  if (suggested)
    return (
      <div className="grid gap-3">
        <p className="text-mute">
          You suggested <strong className="text-fg">{suggested}</strong>. Waiting for {name}.
        </p>
        <form action={action}>
          {fields("DECLINE")}
          <button className="link cursor-pointer" disabled={pending}>
            Withdraw and decline
          </button>
        </form>
        {error}
      </div>
    );

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5">
        <form action={action}>
          {fields("ACCEPT")}
          <button className="btn" disabled={pending}>
            Accept
          </button>
        </form>
        <button type="button" className="btn-line" aria-expanded={open === "suggest"} onClick={() => toggle("suggest")}>
          Suggest another time
        </button>
        <button type="button" className="link cursor-pointer" aria-expanded={open === "decline"} onClick={() => toggle("decline")}>
          Decline
        </button>
      </div>

      {open === "suggest" && (
        <form action={action} className="grid gap-4 border-t border-dashed border-line pt-4">
          {fields("COUNTER")}
          <fieldset className="grid gap-2">
            <legend className="label">Another time</legend>
            <label className="flex items-center gap-2">
              <input type="radio" name="slotId" value="" defaultChecked /> Keep the same time
            </label>
            {otherTimes.map((t) => (
              <label key={t.id} className="flex items-center gap-2">
                <input type="radio" name="slotId" value={t.id} /> {t.label}
              </label>
            ))}
            {otherTimes.length === 0 && (
              <p className="text-sm text-mute">
                No other time has room for this group.{" "}
                <Link className="link" href="/host/times">
                  Add one under My times
                </Link>
              </p>
            )}
          </fieldset>
          <div className="max-w-56">
            <label className="label" htmlFor={`price-${bookingId}`}>
              New total price (€)
            </label>
            <input className="inp" id={`price-${bookingId}`} name="priceEur" type="number" min="1" step="any" inputMode="decimal" />
          </div>
          <div>
            <label className="label" htmlFor={`offer-${bookingId}`}>
              Message
            </label>
            <textarea className="inp" id={`offer-${bookingId}`} name="reply" rows={2} maxLength={1000} />
          </div>
          <div>
            <button className="btn" disabled={pending}>
              Send offer
            </button>
          </div>
        </form>
      )}

      {open === "decline" && (
        <form action={action} className="grid gap-4 border-t border-dashed border-line pt-4">
          {fields("DECLINE")}
          <div>
            <label className="label" htmlFor={`decline-${bookingId}`}>
              A line for {name} (optional)
            </label>
            <textarea className="inp" id={`decline-${bookingId}`} name="reply" rows={2} maxLength={1000} />
          </div>
          <div>
            <button className="btn-line" disabled={pending}>
              Decline request
            </button>
          </div>
        </form>
      )}

      {error}
    </div>
  );
}
