"use client";

import Link from "next/link";
import { useState } from "react";
import { respond } from "@/app/host/(app)/actions";
import { Block } from "@/components/host/Block";
import { FormFeedbackContext } from "@/components/ui/FormFeedback";
import { LinkPending } from "@/components/ui/LinkPending";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { useToast } from "@/components/ui/Toast";
import { dayLabel, timeLabel } from "@/lib/ui/format";
import { useHostForm } from "./useHostForm";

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
  const toast = useToast();
  // Checked by the server (places, state), so not optimistic: the button that sent the form is busy until the answer
  // is in. Accept and decline take the request off this screen, so a toast says where it went; an offer stays on
  // screen as "You suggested …", which says it already. A failure stays inline, under the buttons that are still there.
  const { state, feedback, formProps } = useHostForm(respond, (form) => {
    const kind = form.get("kind");
    if (kind === "ACCEPT") toast.success(`Accepted. ${name} gets an email; the tour is under Agreed tours.`);
    if (kind === "DECLINE") toast.info(`Declined. ${name} gets an email.`);
  });
  const [open, setOpen] = useState<"suggest" | "decline" | null>(null);
  const toggle = (panel: "suggest" | "decline") => setOpen(open === panel ? null : panel);
  const fields = (kind: string) => (
    <>
      <input type="hidden" name="bookingId" value={bookingId} />
      <input type="hidden" name="kind" value={kind} />
    </>
  );
  const error = state.error && (
    <p className="note-bad enter" role="alert">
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
            <LinkPending variant="spinner" />
          </Link>
        </div>
      )}
    </fieldset>
  );
  const declineForm = (
    <form {...formProps} className="grid gap-4 border-t border-dashed border-line pt-4">
      {fields("DECLINE")}
      <div>
        <label className="label" htmlFor={`decline-${bookingId}`}>
          A line for {name} (optional)
        </label>
        <textarea className="inp" id={`decline-${bookingId}`} name="reply" rows={2} maxLength={1000} />
      </div>
      <div>
        <SubmitButton className="btn-line" busyLabel="Declining…">
          Decline request
        </SubmitButton>
      </div>
    </form>
  );

  if (suggested)
    return (
      <FormFeedbackContext value={feedback}>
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
          <form {...formProps}>
            {fields("DECLINE")}
            <SubmitButton className="btn-line" busyLabel="Declining…">
              Withdraw and decline
            </SubmitButton>
          </form>
          {error}
        </div>
      </FormFeedbackContext>
    );

  if (family)
    return (
      <FormFeedbackContext value={feedback}>
        <div className="grid gap-3 border-t border-edge pt-4">
          <form {...formProps} className="grid gap-4">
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
              <SubmitButton busyLabel="Sending…">Send my offer</SubmitButton>
              <button type="button" className="btn-line" aria-expanded={open === "decline"} onClick={() => toggle("decline")}>
                Decline
              </button>
            </div>
          </form>
          {open === "decline" && declineForm}
          {error}
        </div>
      </FormFeedbackContext>
    );

  return (
    <FormFeedbackContext value={feedback}>
      <div className="grid gap-3 border-t border-edge pt-4">
        <div className="flex flex-wrap gap-3">
          <form {...formProps}>
            {fields("ACCEPT")}
            <SubmitButton busyLabel="Accepting…">Accept</SubmitButton>
          </form>
          <button type="button" className="btn-line" aria-expanded={open === "suggest"} onClick={() => toggle("suggest")}>
            Suggest another time
          </button>
          <button type="button" className="btn-line" aria-expanded={open === "decline"} onClick={() => toggle("decline")}>
            Decline
          </button>
        </div>

        {open === "suggest" && (
          <form {...formProps} className="grid gap-4 border-t border-dashed border-line pt-4">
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
              <SubmitButton busyLabel="Sending…">Send offer</SubmitButton>
            </div>
          </form>
        )}

        {open === "decline" && declineForm}

        {error}
      </div>
    </FormFeedbackContext>
  );
}
