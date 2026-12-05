import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AddTimeForm } from "@/components/host/AddTimeForm";
import { HostTitle, Lead } from "@/components/host/HostTitle";
import { dayKey, dayLabel, timeLabel } from "@/lib/ui/format";
import { getDashboard } from "@/lib/ui/hostData";
import type { BookingSlot } from "@/lib/views";

export const metadata: Metadata = { title: "My times" };

export default function TimesPage({ searchParams }: PageProps<"/host/times">) {
  return (
    <>
      <HostTitle>My times</HostTitle>
      <Lead>These are the times guests can ask for.</Lead>
      <Suspense fallback={<p className="text-mute">Loading…</p>}>
        <Times searchParams={searchParams} />
      </Suspense>
    </>
  );
}

type Row = { id: string; startsAt: string; title: string; spotsLeft: number; requests: number; agreedWith: string[] };

async function Times({ searchParams }: { searchParams: PageProps<"/host/times">["searchParams"] }) {
  const d = await getDashboard();
  const fresh = (await searchParams).new;
  const newTour = d.programs.find((p) => p.id === fresh);
  // Full times drop out of upcomingSlots, so agreed and requested times are added from their bookings.
  const rows = new Map<string, Row>();
  const row = (slot: BookingSlot, title: string, spotsLeft = 0) => {
    if (!rows.has(slot.id)) rows.set(slot.id, { ...slot, title, spotsLeft, requests: 0, agreedWith: [] });
    return rows.get(slot.id)!;
  };
  for (const p of d.programs) for (const s of p.upcomingSlots) row(s, p.title, s.spotsLeft);
  for (const r of d.requests) if (r.status === "REQUESTED") row(r.slot, r.program.title).requests++;
  for (const a of d.agreements) row(a.slot, a.program.title).agreedWith.push(a.touristName);
  const all = [...rows.values()].sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  const [y, m, day] = dayKey(new Date().toISOString()).split("-").map(Number);
  // Noon UTC is the same calendar day in Belgrade, whatever the season.
  const week = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(y, m - 1, day + i, 12)).toISOString());
  const later = all.filter((r) => dayKey(r.startsAt) > dayKey(week[6]));

  return (
    <>
      {d.programs.length > 0 ? (
        <>
          {newTour && <p className="note-ok">Tour saved. Now add a time guests can ask for.</p>}
          <AddTimeForm
            programs={d.programs.map(({ id, title }) => ({ id, title }))}
            today={dayKey(week[0])}
            selected={newTour?.id}
          />
        </>
      ) : (
        <p className="panel p-5">
          Times belong to a tour.{" "}
          <Link className="link" href="/host/tours/new">
            Create your first tour
          </Link>
        </p>
      )}
      <section className="panel" aria-label="The next 7 days">
        {week.map((iso) => {
          const today = all.filter((r) => dayKey(r.startsAt) === dayKey(iso));
          return (
            <div key={iso} className="grid gap-2 border-b border-edge px-5 py-3.5 last:border-b-0 sm:grid-cols-[120px_minmax(0,1fr)]">
              <strong>{dayLabel(iso)}</strong>
              <div className="grid gap-1.5">
                {today.length ? today.map((r) => <TimeRow key={r.id} r={r} />) : <span className="text-mute">Nothing planned.</span>}
              </div>
            </div>
          );
        })}
      </section>
      {later.length > 0 && (
        <section className="panel" aria-labelledby="later">
          <h2 id="later" className="border-b border-line px-5 py-3.5 text-lg font-extrabold">
            Later
          </h2>
          <div className="grid gap-1.5 px-5 py-3.5">
            {later.map((r) => (
              <TimeRow key={r.id} r={r} day />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function TimeRow({ r, day = false }: { r: Row; day?: boolean }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
      <time dateTime={r.startsAt} className="font-extrabold tabular-nums">
        {day && `${dayLabel(r.startsAt)}, `}
        {timeLabel(r.startsAt)}
      </time>
      <span>{r.title}</span>
      <span className="text-sm text-mute">
        {r.spotsLeft > 0 ? `${r.spotsLeft} ${r.spotsLeft === 1 ? "place" : "places"} left` : "Full"}
      </span>
      {r.requests > 0 && (
        <Link className="link text-sm" href="/host">
          {r.requests} {r.requests === 1 ? "request" : "requests"}
        </Link>
      )}
      {r.agreedWith.length > 0 && (
        <span className="text-sm font-bold text-ok">Agreed with {r.agreedWith.join(", ")}</span>
      )}
    </div>
  );
}
