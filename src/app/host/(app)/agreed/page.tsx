import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/Badge";
import { AgreementActions } from "@/components/host/AgreementActions";
import { HostTitle, Lead } from "@/components/host/HostTitle";
import { Initial } from "@/components/host/Initial";
import { MeetingPoint } from "@/components/host/MeetingPoint";
import { NoShowButton } from "@/components/host/NoShowButton";
import { AgreedSkeleton } from "@/components/host/Skeletons";
import { LinkPending } from "@/components/ui/LinkPending";
import { dayKey, dayLabel, durationLabel, timeLabel } from "@/lib/ui/format";
import { agreementExtras, getDashboard } from "@/lib/ui/hostData";
import { languageName } from "@/lib/ui/languages";
import { parseRoots } from "@/lib/ui/roots";
import type { HostAgreementView, HostPastView } from "@/lib/views";

export const metadata: Metadata = { title: "Agreed tours" };

export default function AgreedPage() {
  return (
    <>
      <HostTitle>Agreed tours</HostTitle>
      <Suspense fallback={<AgreedSkeleton />}>
        <Agreements />
      </Suspense>
    </>
  );
}

async function Agreements() {
  const { past } = await getDashboard();
  return (
    <>
      <Upcoming />
      <section className="panel" aria-labelledby="past">
        <h2 id="past" className="border-b border-line px-5 py-3.5 text-lg font-extrabold">
          Past tours
        </h2>
        {past.length === 0 ? (
          <p className="px-5 py-4 text-soft">No past tours yet</p>
        ) : (
          past.map((p) => <PastTour key={p.id} p={p} />)
        )}
      </section>
    </>
  );
}

/** An agreed tour of the last 30 days that has started: what happened, and the no-show report while it is open. */
function PastTour({ p }: { p: HostPastView }) {
  return (
    <article className="grid gap-3 border-b border-edge px-5 py-4 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <div className="grid gap-1">
        <p className="font-bold">
          {dayLabel(p.slot.startsAt)}, {timeLabel(p.slot.startsAt)} · {p.program.title}
        </p>
        <p className="text-soft">
          {p.touristName} · {p.guests} {p.guests === 1 ? "person" : "people"} · €{p.finalPriceEur}
        </p>
        {(p.noShow.guest || p.noShow.host) && (
          <div className="flex flex-wrap gap-2">
            {p.noShow.guest && <Badge tone="bad">Guest did not show up</Badge>}
            {p.noShow.host && <Badge tone="bad">The guest reported that you did not show up</Badge>}
          </div>
        )}
      </div>
      {p.canReportNoShow && <NoShowButton bookingId={p.id} name={p.touristName} />}
    </article>
  );
}

async function Upcoming() {
  const { host, agreements } = await getDashboard();
  if (agreements.length === 0) return <Lead>No upcoming agreed tours. Accepted requests move here.</Lead>;
  const sorted = agreements.toSorted((a, b) => a.slot.startsAt.localeCompare(b.slot.startsAt));
  const days = Map.groupBy(sorted, (a) => dayKey(a.slot.startsAt));
  const cash = agreements.reduce((sum, a) => sum + a.finalPriceEur, 0);
  // host.id is the signed-in host: the dashboard was loaded for the session.
  const extras = await agreementExtras(host.id, agreements.map((a) => a.id));
  return (
    <>
      <Lead>
        {agreements.length} {agreements.length === 1 ? "tour is" : "tours are"} agreed. You collect €{cash} in cash in
        total. Call or email a guest if plans change.
      </Lead>
      {[...days.values()].map((list) => (
        <section key={list[0].slot.startsAt} className="panel" aria-label={dayLabel(list[0].slot.startsAt)}>
          <h2 className="border-b border-line px-5 py-3.5 text-lg font-extrabold">{dayLabel(list[0].slot.startsAt)}</h2>
          {list.map((a) => (
            <Agreement key={a.id} a={a} extra={extras.get(a.id)} />
          ))}
        </section>
      ))}
    </>
  );
}

type Extra = { message: string; endsAt: string; meetingPoint: string; place: string; pin: { lat: number; lng: number } | null };

const duration = (from: string, to: string) => durationLabel(Math.round((Date.parse(to) - Date.parse(from)) / 60_000));

function Agreement({ a, extra }: { a: HostAgreementView; extra?: Extra }) {
  const roots = extra ? parseRoots(extra.message) : null;
  const message = roots ? roots.story : extra?.message;
  return (
    <article className="grid gap-4 border-b border-edge px-5 py-[18px] last:border-b-0">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div>
          <p className="display text-[28px]">
            <time dateTime={a.slot.startsAt}>{timeLabel(a.slot.startsAt)}</time>
            {extra && (
              <>
                {"–"}
                <time dateTime={extra.endsAt}>{timeLabel(extra.endsAt)}</time>
              </>
            )}
          </p>
          <span className="font-semibold text-soft">
            {a.program.title}
            {extra && ` · ${duration(a.slot.startsAt, extra.endsAt)}`}
          </span>
        </div>
        <div className="sm:text-right">
          <b className="display block text-[28px]">€{a.finalPriceEur}</b>
          <span className="text-[13px] font-semibold text-soft">in cash, on the day</span>
        </div>
      </div>

      {extra && (
        <MeetingPoint name={extra.meetingPoint} place={extra.place} pin={extra.pin} heading="h3" className="border border-line bg-card p-4" />
      )}

      <div className="grid gap-3">
        <div className="flex items-center gap-3.5">
          <Initial name={a.touristName} />
          <div className="min-w-0">
            <strong className="block text-[19px] leading-tight">{a.touristName}</strong>
            <span className="text-sm font-semibold text-soft">
              {a.guests} {a.guests === 1 ? "person" : "people"}
            </span>
          </div>
        </div>
        {roots && (
          <dl className="grid gap-x-3 gap-y-0.5 sm:grid-cols-[150px_minmax(0,1fr)]">
            <dt className="text-soft">Family village</dt>
            <dd className="font-bold">{roots.place}</dd>
            <dt className="text-soft">They speak</dt>
            <dd>{roots.languages.map(languageName).join(", ") || "Not given"}</dd>
          </dl>
        )}
        {message && (
          <blockquote className="max-w-[64ch] border-l-[3px] border-mute bg-card px-3.5 py-2.5 whitespace-pre-wrap text-soft">{message}</blockquote>
        )}
        <div className="flex flex-wrap gap-2">
          {a.touristPhone ? (
            <a className="btn-line px-3.5 py-2 text-sm" href={`tel:${a.touristPhone.replace(/s/g, "")}`}>
              Call {a.touristPhone}
            </a>
          ) : (
            <span className="border border-dashed border-line px-3.5 py-2 text-sm text-soft">No phone given</span>
          )}
          <a className="btn-line max-w-full px-3.5 py-2 text-sm [overflow-wrap:anywhere]" href={`mailto:${a.touristEmail}`}>
            Email {a.touristEmail}
          </a>
        </div>
      </div>

      <div className="flex flex-wrap items-start gap-3 border-t border-dashed border-line pt-4">
        <Link className="btn" href={`/host/tours/${a.program.id}`}>
          Tour details
          <LinkPending variant="spinner" />
        </Link>
        <AgreementActions bookingId={a.id} name={a.touristName} />
      </div>
    </article>
  );
}
