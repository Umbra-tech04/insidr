"use client";

import Link from "next/link";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import { respond, type FormState } from "@/app/host/(app)/actions";
import { Block } from "@/components/host/Block";
import { dayLabel, timeLabel } from "@/lib/ui/format";

type Time = { startsAt: string; spotsLeft: number | null };

type Props = {
  bookingId: string;
  name: string;
  /** The time the guest asked for; spotsLeft is null when the time is full. */
  asked: Time;
  /** Other times of the same tour with room for this group. */
  otherTimes: (Time & { id: string })[];
  /** What the host already offered; set while the request is COUNTER_OFFERED. */
  suggested: string | null;
  /** The words the host sent with that offer. */
  sentReply?: string | null;
  /** Set for a family-village request: the answer is a written offer, never a bare Accept. */
  family?: { usualTotal: number } | null;
};

const places = (n: number | null) => (!n ? "Full" : `${n} ${n === 1 ? "place" : "places"} left`);

function TimeCard({ value, time, caption, checked = false }: { value: string; time: Time; caption?: string; checked?: boolean }) {
  return (
    <label className="relative grid cursor-pointer content-start gap-0.5 border border-line bg-card p-3 pr-9 hover:border-strong has-checked:border-acc has-checked:bg-panel has-checked:ring-2 has-checked:ring-acc has-checked:ring-inset">
      <input type="radio" name="slotId" value={value} defaultChecked={checked} className="absolute top-3.5 right-3 size-4 accent-[var(--acc)]" />
      {caption && <span className="text-xs font-bold tracking-wide text-acc uppercase">{caption}</span>}
      <strong className="leading-tight">{dayLabel(time.startsAt)}</strong>
      <span className="display text-[26px]">{timeLabel(time.startsAt)}</span>
      <span className={`text-sm font-semibold ${time.spotsLeft ? "text-soft" : "text-bad"}`}>{places(time.spotsLeft)}</span>
    </label>
  );
}

export function RequestActions({ bookingId, name, asked, otherTimes, suggested, sentReply, family }: Props) {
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
  const times = (sameCaption: string) => (
    <fieldset className="grid gap-2">
      <legend className="label">{family ? "Time" : "Another time"}</legend>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2">
        <TimeCard value="" time={asked} caption={sameCaption} checked />
        {otherTimes.map((t) => (
          <TimeCard key={t.id} value={t.id} time={t} />
        ))}
      </div>
      {otherTimes.length === 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-soft">
          No other time has room for this group.
          <Link className="btn-line px-3 py-1.5 text-sm" href="/host/times">
            Add one under My times
          </Link>
        </div>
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
      <>
        <Block title="Your answer">
          <p className="border border-acc bg-card px-4 py-3">
            You suggested <strong>{suggested}</strong>.{" "}
            <span className="font-bold text-acc">Waiting for {name}.</span>
          </p>
          {sentReply && (
            <blockquote className="max-w-[64ch] border-l-[3px] border-acc bg-card px-3.5 py-2.5 whitespace-pre-wrap">
              <span className="label">Your reply</span>
              {sentReply}
            </blockquote>
          )}
        </Block>
        <div className="grid gap-3 border-t border-edge pt-4">
          <form action={action} onSubmit={submit}>
            {fields("DECLINE")}
            <button className="btn-line" disabled={pending}>
              Withdraw and decline
            </button>
          </form>
          {error}
        </div>
      </>
    );

  if (family)
    return (
      <div className="grid gap-3 border-t border-edge pt-4">
        <form action={action} onSubmit={submit} className="grid gap-4">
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
            <p id={`reply-hint-${bookingId}`} className="mt-1 text-sm text-soft">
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
          <div className="flex flex-wrap gap-3">
            <button className="btn" disabled={pending}>
              Send my offer
            </button>
            <button type="button" className="btn-line" aria-expanded={open === "decline"} onClick={() => toggle("decline")}>
              Decline
            </button>
          </div>
        </form>
        {open === "decline" && declineForm}
        {error}
      </div>
    );

  return (
    <div className="grid gap-3 border-t border-edge pt-4">
      <div className="flex flex-wrap gap-3">
        <form action={action} onSubmit={submit}>
          {fields("ACCEPT")}
          <button className="btn" disabled={pending}>
            Accept
          </button>
        </form>
        <button type="button" className="btn-line" aria-expanded={open === "suggest"} onClick={() => toggle("suggest")}>
          Suggest another time
        </button>
        <button type="button" className="btn-line" aria-expanded={open === "decline"} onClick={() => toggle("decline")}>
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
