import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { HostTitle, Lead } from "@/components/host/HostTitle";
import { RouteView } from "@/components/host/RouteView";
import { dayLabel, durationLabel, priceModeLabel, timeLabel } from "@/lib/ui/format";
import { hostTour } from "@/lib/ui/hostData";
import { requireHostId } from "@/lib/ui/session";

export const metadata: Metadata = { title: "Tour details" };

export default function TourPage({ params }: PageProps<"/host/tours/[id]">) {
  return (
    <Suspense fallback={<p className="text-mute">Loading…</p>}>
      <Tour params={params} />
    </Suspense>
  );
}

const STATUS = {
  CONFIRMED: { text: "Agreed", tone: "border-ok text-ok" },
  REQUESTED: { text: "Request", tone: "border-acc text-acc" },
  COUNTER_OFFERED: { text: "Offer sent", tone: "border-line text-soft" },
} as const;

async function Tour({ params }: { params: PageProps<"/host/tours/[id]">["params"] }) {
  const { id } = await params;
  // The host comes from the session; a tour that is not theirs is simply not found.
  const t = await hostTour(await requireHostId(), id, new Date());
  if (!t) notFound();
  const mapQuery = encodeURIComponent(`${t.meetingPoint}, ${t.location.name}`);
  return (
    <>
      <HostTitle>{t.title}</HostTitle>
      <Lead>
        {t.location.name} · €{t.priceEur} {priceModeLabel(t.priceMode)} · {durationLabel(t.durationMinutes)} · up to {t.maxGuests}{" "}
        {t.maxGuests === 1 ? "guest" : "guests"} · {t.views} views
      </Lead>
      <div className="flex flex-wrap gap-3">
        <Link className="btn" href={`/host/times?tour=${t.id}#add`}>
          + Add a time
        </Link>
        <Link className="btn-line" href={`/programs/${t.id}`}>
          See it as guests do
        </Link>
        <Link className="btn-line" href="/host/tours">
          All tours
        </Link>
      </div>

      <section className="panel flex flex-wrap items-center justify-between gap-3 p-5" aria-labelledby="meet">
        <div>
          <h2 id="meet" className="text-xs font-bold tracking-wide text-soft uppercase">
            Meeting point
          </h2>
          <p className="text-lg font-bold">{t.meetingPoint}</p>
          <p className="text-sm text-soft">{t.location.name}</p>
        </div>
        <a className="btn-line" href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`} target="_blank" rel="noopener noreferrer">
          Open in maps<span className="sr-only"> (opens in a new tab)</span>
        </a>
      </section>

      <section className="panel grid gap-4 p-5" aria-labelledby="route">
        <h2 id="route" className="text-lg font-extrabold">
          Route
        </h2>
        {t.stops.length === 0 ? (
          <p className="text-soft">This tour has no route drawn.</p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <RouteView center={[t.stops[0].lat, t.stops[0].lng]} stops={t.stops} />
            <ol className="grid content-start gap-2">
              {t.stops.map((s, i) => (
                <li key={s.id} className="grid grid-cols-[28px_minmax(0,1fr)] gap-x-2.5 border border-line bg-card p-2.5">
                  <span className="grid h-7 place-items-center bg-amber text-sm font-extrabold text-onamber">{i + 1}</span>
                  <div>
                    <strong className="block leading-tight">{s.name}</strong>
                    {s.note && <p className="text-sm text-soft">{s.note}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>

      <section className="grid gap-3" aria-labelledby="times">
        <h2 id="times" className="text-lg font-extrabold">
          Times and bookings
        </h2>
        {t.slots.length === 0 && (
          <div className="panel grid justify-items-start gap-3 p-5">
            <p className="text-soft">No upcoming times. Guests can only ask for a time you have added.</p>
            <Link className="btn-line" href={`/host/times?tour=${t.id}#add`}>
              Add a time
            </Link>
          </div>
        )}
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3">
          {t.slots.map((s) => {
            const taken = s.bookings.filter((b) => b.status === "CONFIRMED").reduce((n, b) => n + b.guests, 0);
            return (
              <li key={s.id} className="panel grid content-start gap-2 p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <strong>{dayLabel(s.startsAt)}</strong>
                  <span className="text-sm font-semibold text-soft">
                    {/* A private tour is one group per time; an open one fills up place by place. */}
                    {t.groupType === "PRIVATE" ? (taken ? "Booked" : "Free") : `${taken} of ${t.maxGuests} booked`}
                  </span>
                </div>
                <p className="display text-[26px]">
                  <time dateTime={s.startsAt}>{timeLabel(s.startsAt)}</time>–<time dateTime={s.endsAt}>{timeLabel(s.endsAt)}</time>
                </p>
                {s.bookings.length === 0 ? (
                  <p className="text-sm text-mute">No bookings yet.</p>
                ) : (
                  <ul className="grid gap-1.5">
                    {s.bookings.map((b) => (
                      <li key={b.id} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className={`tag bg-transparent ${STATUS[b.status].tone}`}>{STATUS[b.status].text}</span>
                        <span className="font-semibold">{b.touristName}</span>
                        <span className="text-sm text-soft">
                          {b.guests} {b.guests === 1 ? "person" : "people"}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {s.bookings.some((b) => b.status === "REQUESTED") && (
                  <Link className="btn-line w-fit px-3 py-1.5 text-sm" href="/host">
                    Answer in Requests
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="panel grid gap-2 p-5" aria-labelledby="what">
        <h2 id="what" className="text-lg font-extrabold">
          What happens
        </h2>
        <p className="max-w-[70ch] whitespace-pre-wrap text-soft">{t.description}</p>
      </section>
    </>
  );
}
