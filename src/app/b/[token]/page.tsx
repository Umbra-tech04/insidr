import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm, Submit } from "@/components/tourist/ActionForm";
import { MeetingMap } from "@/components/tourist/MeetingMap";
import { LinkPending } from "@/components/ui/LinkPending";
import { BookingError, getBookingForTourist } from "@/lib/services/bookings";
import { dayKey, dayLabel, timeLabel, totalPrice } from "@/lib/ui/format";
import { meetingSpot } from "@/lib/ui/guides";
import { parseRoots, ROOTS_LANGUAGES, ROOTS_PROMISE, type RootsRequest } from "@/lib/ui/roots";
import type { BookingSlot, BookingView } from "@/lib/views";
import { acceptOffer, cancelBooking, reportHostNoShow, sendReview, type ActionState } from "./actions";
import { BookingSkeleton } from "./BookingSkeleton";

export const metadata: Metadata = { title: "Your booking" };

export default function BookingPage(props: PageProps<"/b/[token]">) {
  return (
    <main className="mx-auto grid max-w-3xl gap-6 px-4 pt-8 pb-20">
      <Suspense fallback={<BookingSkeleton />}>
        <Booking {...props} />
      </Suspense>
    </main>
  );
}

const when = (s: BookingSlot) => `${dayLabel(s.startsAt)}, ${timeLabel(s.startsAt)}`;
const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;
const firstName = (name: string) => name.split(" ")[0];

async function Booking({ params, searchParams }: PageProps<"/b/[token]">) {
  const [{ token }, sp] = await Promise.all([params, searchParams]);
  await io(); // the service reads the clock
  let b: BookingView;
  try {
    b = await getBookingForTourist(token);
  } catch (e) {
    if (e instanceof BookingError && e.code === "NOT_FOUND") notFound();
    throw e;
  }
  const host = firstName(b.host.name);
  const closed = b.status === "DECLINED" || b.status === "CANCELLED" || b.status === "EXPIRED";
  const roots = b.message ? parseRoots(b.message) : null;
  const open = b.status === "EMAIL_PENDING" || b.status === "REQUESTED" || b.status === "COUNTER_OFFERED";
  // The place is read only once the meeting is agreed (contact is filled only then), so no other state can leak it.
  const spot = b.status === "CONFIRMED" && b.contact ? await meetingSpot(b.program.id) : null;

  return (
    <>
      <header className="panel flex items-center gap-4 p-4">
        <div className="relative size-20 flex-none overflow-hidden bg-card">
          {b.host.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- host photos come from any host, no fixed domain for next/image
            <img src={b.host.photoUrl} alt="" className="size-full object-cover" />
          ) : (
            <span aria-hidden="true" className="display grid size-full place-items-center text-4xl text-amber">
              {b.host.name[0]}
            </span>
          )}
        </div>
        <div className="grid min-w-0 gap-0.5">
          <h1 className="display text-[clamp(24px,4vw,34px)]">{b.host.name}</h1>
          {roots ? (
            <>
              <p className="font-bold">Family village visit with {host}</p>
              <p className="font-bold text-acc">{roots.place}</p>
            </>
          ) : (
            <p className="font-bold">{b.program.title}</p>
          )}
          <p className="text-sm text-soft">
            {when(b.slot)} · {people(b.guests)}
          </p>
          <Link href={`/programs/${b.program.id}`} className="btn-line px-3 py-2 text-sm mt-1 justify-self-start">
            {host}&apos;s page
            <LinkPending variant="spinner" />
          </Link>
        </div>
      </header>

      {closed ? null : <Steps status={b.status} />}

      <section className="grid gap-4">
        {roots && b.hostReply && (
          <figure className="grid gap-2 border-2 border-amber bg-panel px-5 py-4">
            <figcaption className="label mb-0 text-acc">{host}&apos;s reply</figcaption>
            <blockquote className="text-lg whitespace-pre-line">{b.hostReply}</blockquote>
          </figure>
        )}
        <State b={b} host={host} token={token} fullClosed={sp.closed === "full"} roots={roots} spot={spot} />
        {roots && <Told roots={roots} host={host} />}
        {roots && open && <p className="text-[13px] text-soft">{ROOTS_PROMISE}</p>}
      </section>

      {closed && (
        <Link href={roots ? `/roots?${new URLSearchParams({ place: roots.place })}` : "/"} className="btn justify-self-start">
          Find another local
          <LinkPending variant="spinner" />
        </Link>
      )}
    </>
  );
}

function Steps({ status }: { status: BookingView["status"] }) {
  const steps = ["Requested", ...(status === "COUNTER_OFFERED" ? ["New offer"] : []), "Agreed", "Done"];
  const now = {
    EMAIL_PENDING: "Requested",
    REQUESTED: "Requested",
    COUNTER_OFFERED: "New offer",
    CONFIRMED: "Agreed",
    COMPLETED: "Done",
  }[status as string];
  const at = steps.indexOf(now ?? "");
  return (
    <ol className="grid auto-cols-fr grid-flow-col gap-1" aria-label="Where your booking stands">
      {steps.map((s, i) => (
        <li
          key={s}
          aria-current={i === at ? "step" : undefined}
          className={`border-t-4 pt-2 text-sm font-bold ${i < at ? "border-ok text-soft" : i === at ? "border-amber text-fg" : "border-line text-mute"}`}
        >
          {s}
        </li>
      ))}
    </ol>
  );
}

function State({
  b,
  host,
  token,
  fullClosed,
  roots,
  spot,
}: {
  b: BookingView;
  host: string;
  token: string;
  fullClosed: boolean;
  roots: RootsRequest | null;
  spot: { lat: number; lng: number } | null;
}) {
  const h2 = "display text-[clamp(26px,4vw,36px)] leading-tight";
  // Steps that cannot be undone ask once more; a second click on the button closes it again (works without JavaScript too).
  // Each step changes the booking, so the form leaves the page when it succeeds: busy only, then the new state shows.
  const confirmForm = (action: () => Promise<ActionState>, label: string, confirm: string, busy: string, consequence: string) => (
    <details className="justify-self-start">
      <summary className="btn-line cursor-pointer list-none [&::-webkit-details-marker]:hidden">{label}</summary>
      <div className="panel mt-2 grid max-w-[46ch] gap-3 p-4">
        <p>{consequence}</p>
        <ActionForm action={action}>
          <Submit className="btn-line justify-self-start border-bad text-bad" busyLabel={busy}>
            {confirm}
          </Submit>
        </ActionForm>
      </div>
    </details>
  );
  const cancelForm = (label: string, confirm: string, busy: string, consequence: string) =>
    b.canCancel && confirmForm(cancelBooking.bind(null, token), label, confirm, busy, consequence);
  // Once the tour has started, either side can say the other did not come.
  const noShowParts = (
    <>
      {b.noShow.guest && (
        <p className="note-bad">
          {host} reported that you did not show up. Hosts see how many agreed tours a guest missed.
        </p>
      )}
      {b.canReportNoShow &&
        confirmForm(
          reportHostNoShow.bind(null, token),
          `${host} did not show up`,
          "Yes, report it",
          "Reporting…",
          `We tell ${host}, and guests see on ${host}'s page how many agreed tours were missed. You cannot review this tour afterwards.`,
        )}
    </>
  );
  if (b.noShow.host) {
    return (
      <>
        <h2 className={h2}>You reported that {host} did not show up</h2>
        <p className="text-soft">We told {host}. Other guests see this on the host&apos;s page.</p>
      </>
    );
  }
  // The same host, day and group again, for a new request.
  const again = new URLSearchParams({ date: dayKey(b.slot.startsAt), people: String(b.guests) });
  if (roots) {
    again.set("roots", roots.place);
    if (roots.languages.length) again.set("lang", roots.languages.join(","));
  }

  switch (b.status) {
    case "EMAIL_PENDING":
      return (
        <>
          <h2 className={h2}>Check your email</h2>
          <p className="text-soft">
            We sent a link to <strong className="text-fg">{b.touristEmail}</strong>. Open it to send your request to {host}.
          </p>
          <p className="text-sm text-soft">
            No email after a few minutes? Look in your spam folder. Wrong address? Send a new request: this one never reaches {host} and
            holds no place.
          </p>
          <Link href={`/programs/${b.program.id}?${again}`} className="btn-line justify-self-start">
            Send a new request
            <LinkPending variant="spinner" />
          </Link>
        </>
      );
    case "REQUESTED":
      return (
        <>
          <h2 className={h2}>{host} has your request</h2>
          <p className="text-soft">Hosts usually answer within a day.</p>
          {b.message && !roots && <Quote label="Your message">{b.message}</Quote>}
          {cancelForm("Cancel request", "Yes, cancel it", "Cancelling…", `${host} gets a note that you cancelled.`)}
        </>
      );
    case "COUNTER_OFFERED": {
      const offer = b.counterOffer;
      return (
        <>
          <h2 className={h2}>{roots ? "Agree on the visit" : `${host} suggests something else`}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="panel grid gap-1 border-amber p-4">
              <span className="label">{roots ? `${host} offers` : "New offer"}</span>
              <strong>{offer?.slot ? when(offer.slot) : `${when(b.slot)} (same time)`}</strong>
              <span>
                €{offer?.priceEur ?? totalPrice(b.program.priceEur, b.program.priceMode, b.guests)} in total, {people(b.guests)}
              </span>
            </div>
            {!roots && (
              <div className="panel grid gap-1 p-4 text-soft">
                <span className="label">You asked for</span>
                <span>{when(b.slot)}</span>
                <span>
                  €{totalPrice(b.program.priceEur, b.program.priceMode, b.guests)} in total, {people(b.guests)}
                </span>
              </div>
            )}
          </div>
          {b.hostReply && !roots && <Quote label={`${host} says`}>{b.hostReply}</Quote>}
          <div className="flex flex-wrap items-start gap-3">
            <ActionForm action={acceptOffer.bind(null, token)}>
              <Submit className="btn-accent" busyLabel="Accepting…">
                Accept
              </Submit>
            </ActionForm>
            {cancelForm("No, thanks", "Yes, close my request", "Closing…", `This closes your request. ${host} gets a note.`)}
          </div>
        </>
      );
    }
    case "CONFIRMED":
      return (
        <>
          <h2 className={h2}>You are in</h2>
          <dl className="panel grid gap-px sm:grid-cols-2">
            <Fact term="Meet at">
              {b.program.meetingPoint}
              <div className="mt-2 grid gap-2">
                {spot && <MeetingMap lat={spot.lat} lng={spot.lng} name={b.program.meetingPoint} />}
                <a
                  className="btn-line justify-self-start px-3 py-2 text-sm"
                  href={
                    spot
                      ? `https://www.openstreetmap.org/?mlat=${spot.lat}&mlon=${spot.lng}#map=17/${spot.lat}/${spot.lng}`
                      : `https://www.openstreetmap.org/search?query=${encodeURIComponent(b.program.meetingPoint)}`
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  Open in maps
                </a>
              </div>
            </Fact>
            <Fact term="When">{when(b.slot)}</Fact>
            <Fact term="Who">{people(b.guests)}</Fact>
            <Fact term="Bring">€{b.finalPriceEur} in cash, on the day</Fact>
            {b.contact && (
              <Fact term={`Reach ${host}`}>
                {b.contact.hostPhone && <span className="block">{b.contact.hostPhone}</span>}
                <span className="block [overflow-wrap:anywhere]">{b.contact.hostEmail}</span>
                <span className="mt-2 flex flex-wrap gap-2">
                  {b.contact.hostPhone && (
                    <a className="btn-line px-3 py-2 text-sm" href={`tel:${b.contact.hostPhone.replace(/\s/g, "")}`}>
                      Call {host}
                    </a>
                  )}
                  <a className="btn-line px-3 py-2 text-sm" href={`mailto:${b.contact.hostEmail}`}>
                    Email {host}
                  </a>
                </span>
              </Fact>
            )}
          </dl>
          {noShowParts}
          {cancelForm("Cancel booking", "Yes, cancel my booking", "Cancelling…", `${host} gets a note that you cannot come. Cancel only if you really cannot make it.`)}
        </>
      );
    case "COMPLETED": {
      const mine = b.reviews.tourist;
      return (
        <>
          <h2 className={h2}>How was it with {host}?</h2>
          {b.canReview ? (
            <ActionForm action={sendReview.bind(null, token)} className="panel p-5">
              <fieldset>
                <legend className="label">Your rating</legend>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    // A star is lit when it or a later star is checked.
                    <label
                      key={n}
                      className="cursor-pointer text-mute opacity-45 has-[:checked]:text-acc has-[:checked]:opacity-100 [&:has(~label_:checked)]:text-acc [&:has(~label_:checked)]:opacity-100"
                    >
                      <input type="radio" name="rating" value={n} required className="peer sr-only" />
                      <span className="text-3xl peer-focus-visible:outline-2 peer-focus-visible:outline-amber">
                        ★<span className="sr-only">{n} of 5 stars</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div>
                <label className="label" htmlFor="review-text">
                  Your words (optional)
                </label>
                <textarea id="review-text" name="text" rows={4} className="inp" placeholder={`What was it like with ${host}?`} />
              </div>
              <Submit className="btn justify-self-start" busyLabel="Sending review…">
                Send review
              </Submit>
            </ActionForm>
          ) : mine ? (
            <Quote label="Your review">
              <span className="text-acc" role="img" aria-label={`${mine.rating} of 5 stars`}>
                {"★".repeat(mine.rating)}
                {"☆".repeat(5 - mine.rating)}
              </span>
              {mine.text && <span className="mt-1 block">{mine.text}</span>}
            </Quote>
          ) : null}
          {noShowParts}
        </>
      );
    }
    case "DECLINED":
      return (
        <>
          <h2 className={h2}>{host} could not take this one</h2>
          {fullClosed && <p className="note-bad">That time filled up in the meantime, so this request was closed.</p>}
          {b.hostReply && !roots && <Quote label={`${host} says`}>{b.hostReply}</Quote>}
        </>
      );
    case "CANCELLED":
      return <h2 className={h2}>This request was cancelled</h2>;
    case "EXPIRED":
      return <h2 className={h2}>This request ran out of time before it was answered</h2>;
  }
}

/** The family story as the visitor wrote it, in paragraphs, with their languages. */
function Told({ roots, host }: { roots: RootsRequest; host: string }) {
  return (
    <figure className="panel grid gap-2 px-4 py-3">
      <figcaption className="label mb-0">What you told {host}</figcaption>
      <blockquote className="grid gap-2">
        {roots.story.split(/\n\s*\n/).map((para, i) => (
          <p key={i} className="whitespace-pre-line">
            {para}
          </p>
        ))}
      </blockquote>
      {roots.languages.length > 0 && (
        <p className="text-sm text-soft">You speak: {roots.languages.map((l) => ROOTS_LANGUAGES[l]).join(", ")}</p>
      )}
    </figure>
  );
}

function Quote({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <figure className="panel grid gap-1 px-4 py-3">
      <figcaption className="label mb-0">{label}</figcaption>
      <blockquote>{children}</blockquote>
    </figure>
  );
}

function Fact({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="bg-panel px-4 py-3">
      <dt className="text-[13px] font-bold text-soft">{term}</dt>
      <dd className="font-bold">{children}</dd>
    </div>
  );
}
