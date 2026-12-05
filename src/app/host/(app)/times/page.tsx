import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AddTimeForm } from "@/components/host/AddTimeForm";
import { HostTitle, Lead } from "@/components/host/HostTitle";
import { TimesSkeleton } from "@/components/host/Skeletons";
import { LinkPending } from "@/components/ui/LinkPending";
import { dayKey, dayLabel, timeLabel } from "@/lib/ui/format";
import { getDashboard } from "@/lib/ui/hostData";
import type { BookingSlot } from "@/lib/views";

export const metadata: Metadata = { title: "My times" };

export default function TimesPage({ searchParams }: PageProps<"/host/times">) {
  return (
    <>
      <HostTitle>My times</HostTitle>
      <Lead>These are the times guests can ask for.</Lead>
      <Suspense fallback={<TimesSkeleton />}>
        <Times searchParams={searchParams} />
      </Suspense>
    </>
  );
}

type Card = {
  id: string;
  startsAt: string;
  title: string;
  spotsLeft: number;
  requests: number;
  agreed: { name: string; guests: number }[];
};

const isDay = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

async function Times({ searchParams }: { searchParams: PageProps<"/host/times">["searchParams"] }) {
  const d = await getDashboard();
  const query = await searchParams;
  const newTour = d.programs.find((p) => p.id === query.new);
  const preselect = newTour ?? d.programs.find((p) => p.id === query.tour);
  // Full times drop out of upcomingSlots, so agreed and requested times are added from their bookings.
  const cards = new Map<string, Card>();
  const card = (slot: BookingSlot, title: string, spotsLeft = 0) => {
    if (!cards.has(slot.id)) cards.set(slot.id, { ...slot, title, spotsLeft, requests: 0, agreed: [] });
    return cards.get(slot.id)!;
  };
  for (const p of d.programs) for (const s of p.upcomingSlots) card(s, p.title, s.spotsLeft);
  for (const r of d.requests) if (r.status === "REQUESTED") card(r.slot, r.program.title).requests++;
  for (const a of d.agreements) card(a.slot, a.program.title).agreed.push({ name: a.touristName, guests: a.guests });
  const byDay = Map.groupBy(
    [...cards.values()].sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    (c) => dayKey(c.startsAt),
  );

  const [y, m, day] = dayKey(new Date().toISOString()).split("-").map(Number);
  // Noon UTC is the same calendar day in Belgrade, whatever the season.
  const week = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(y, m - 1, day + i, 12)).toISOString());
  const weekKeys = new Set(week.map(dayKey));
  const later = [...byDay.keys()].filter((k) => !weekKeys.has(k) && k > dayKey(week[6]));

  if (d.programs.length === 0)
    return (
      <div className="panel grid justify-items-start gap-3 p-5">
        <p>Times belong to a tour. Start with the tour, then add the times guests can ask for.</p>
        <Link className="btn" href="/host/tours/new">
          Create your first tour
          <LinkPending variant="spinner" />
        </Link>
      </div>
    );

  return (
    <>
      {newTour && <p className="note-ok enter">Tour saved. Now add a time guests can ask for.</p>}
      <AddTimeForm
        programs={d.programs.map(({ id, title }) => ({ id, title }))}
        today={dayKey(week[0])}
        selected={preselect?.id}
        day={isDay(query.date) ? query.date : undefined}
      />
      <Board title="The next 7 days" days={week.map((iso) => ({ key: dayKey(iso), label: dayLabel(iso), cards: byDay.get(dayKey(iso)) ?? [] }))} />
      {later.length > 0 && (
        <Board title="Later" days={later.map((k) => ({ key: k, label: dayLabel(byDay.get(k)![0].startsAt), cards: byDay.get(k)! }))} />
      )}
    </>
  );
}

function Board({ title, days }: { title: string; days: { key: string; label: string; cards: Card[] }[] }) {
  const id = title.toLowerCase().replace(/\W+/g, "-");
  return (
    <section aria-labelledby={id} className="grid gap-3">
      <h2 id={id} className="text-lg font-extrabold">
        {title}
      </h2>
      {/* One column per day; on narrow screens the board scrolls sideways a day at a time. */}
      <ol className="grid snap-x snap-mandatory auto-cols-[minmax(200px,1fr)] grid-flow-col gap-3 overflow-x-auto pb-2">
        {days.map((d) => (
          <li key={d.key} className="panel grid snap-start content-start gap-2 p-2.5" aria-label={d.label}>
            <div className="flex items-center justify-between gap-2 px-1 pb-1">
              <strong>{d.label}</strong>
              <Link className="btn-line px-2.5 py-1 text-sm" href={`/host/times?date=${d.key}#add`} aria-label={`Add a time on ${d.label}`}>
                + Add
                <LinkPending variant="spinner" />
              </Link>
            </div>
            {d.cards.length === 0 && <p className="border border-dashed border-line px-3 py-4 text-center text-sm text-mute">Nothing planned</p>}
            {d.cards.map((c) => (
              <TimeCard key={c.id} c={c} />
            ))}
          </li>
        ))}
      </ol>
    </section>
  );
}

function TimeCard({ c }: { c: Card }) {
  const guests = c.agreed.reduce((n, a) => n + a.guests, 0);
  return (
    <article className={`grid gap-1.5 border bg-card p-3 ${c.agreed.length ? "border-ok" : c.requests ? "border-acc" : "border-line"}`}>
      <time dateTime={c.startsAt} className="display text-[26px]">
        {timeLabel(c.startsAt)}
      </time>
      <strong className="leading-snug">{c.title}</strong>
      <span className={`text-sm font-semibold ${c.spotsLeft > 0 ? "text-soft" : "text-bad"}`}>
        {c.spotsLeft > 0 ? `${c.spotsLeft} ${c.spotsLeft === 1 ? "place" : "places"} left` : "Full"}
      </span>
      {c.agreed.length > 0 && (
        <p className="text-sm font-bold text-ok">
          Agreed: {c.agreed.map((a) => a.name).join(", ")} · {guests} {guests === 1 ? "guest" : "guests"}
        </p>
      )}
      {c.requests > 0 && (
        <Link className="btn-line w-fit px-2.5 py-1 text-sm" href="/host">
          {c.requests} {c.requests === 1 ? "request" : "requests"} to answer
          <LinkPending variant="spinner" />
        </Link>
      )}
    </article>
  );
}
