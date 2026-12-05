"use client";

import Link from "next/link";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import { respond, type FormState } from "@/app/host/(app)/actions";

type Props = {
  bookingId: string;
  name: string;
  /** Other times of the same tour with room for this group. */
  otherTimes: { id: string; label: string }[];
  /** What the host already offered; set while the request is COUNTER_OFFERED. */
  suggested: string | null;
  /** The words the host sent with that offer. */
  sentReply?: string | null;
  /** Set for a family-village request: the answer is a written offer, never a bare Accept. */
  family?: { usualTotal: number } | null;
};

export function RequestActions({ bookingId, name, otherTimes, suggested, sentReply, family }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(respond, { error: null });
  const [open, setOpen] = useState<"suggest" | "decline" | null>(null);
  const toggle = (panel: "suggest" | "decline") => setOpen(open === panel ? null : panel);
  // action= keeps it a POST before hydration; onSubmit then submits without the reset React does after a form action.
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  };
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
  const times = (sameLabel: string) => (
    <fieldset className="grid gap-2">
      <legend className="label">{family ? "Time" : "Another time"}</legend>
      <label className="flex items-center gap-2">
        <input type="radio" name="slotId" value="" defaultChecked /> {sameLabel}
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
  );
  const declineForm = (
    <form action={action} onSubmit={submit} className="grid gap-4 border-t border-dashed border-line pt-4">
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
  );

  if (suggested)
    return (
      <div className="grid gap-3">
        <p className="text-mute">
          You suggested <strong className="text-fg">{suggested}</strong>. Waiting for {name}.
        </p>
        {sentReply && (
          <blockquote className="max-w-[64ch] border-l-[3px] border-acc bg-card px-3.5 py-2.5 whitespace-pre-wrap">
            <span className="label">Your reply</span>
            {sentReply}
          </blockquote>
        )}
        <form action={action} onSubmit={submit}>
          {fields("DECLINE")}
          <button className="link cursor-pointer" disabled={pending}>
            Withdraw and decline
          </button>
        </form>
        {error}
      </div>
    );

  if (family)
    return (
      <div className="grid gap-3">
        <form action={action} onSubmit={submit} className="grid gap-4 border-t border-dashed border-line pt-4">
          {fields("COUNTER")}
          <input type="hidden" name="mode" value="roots" />
          <h3 className="font-extrabold">Reply with an offer</h3>
          <div>
            <label className="label" htmlFor={`reply-${bookingId}`}>
              Your reply
            </label>
            <textarea
              className="inp"
              id={`reply-${bookingId}`}
              name="reply"
              rows={4}
              required
              maxLength={1000}
              aria-describedby={`reply-hint-${bookingId}`}
            />
            <p id={`reply-hint-${bookingId}`} className="mt-1 text-sm text-mute">
              Say what you know about the place, which language you can speak with them, and where you would meet.
            </p>
          </div>
          <div className="max-w-56">
            <label className="label" htmlFor={`price-${bookingId}`}>
              Price in total (€)
            </label>
            <input
              className="inp"
              id={`price-${bookingId}`}
              name="priceEur"
              type="number"
              min="1"
              step="any"
              inputMode="decimal"
              required
              defaultValue={family.usualTotal}
            />
          </div>
          {times("The time they asked for")}
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5">
            <button className="btn" disabled={pending}>
              Send my offer
            </button>
            <button type="button" className="link cursor-pointer" aria-expanded={open === "decline"} onClick={() => toggle("decline")}>
              Decline
            </button>
          </div>
        </form>
        {open === "decline" && declineForm}
        {error}
      </div>
    );

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5">
        <form action={action} onSubmit={submit}>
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
        <form action={action} onSubmit={submit} className="grid gap-4 border-t border-dashed border-line pt-4">
          {fields("COUNTER")}
          {times("Keep the same time")}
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

      {open === "decline" && declineForm}

      {error}
    </div>
  );
}
