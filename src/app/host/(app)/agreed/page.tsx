import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AgreementActions } from "@/components/host/AgreementActions";
import { HostTitle, Lead } from "@/components/host/HostTitle";
import { Initial } from "@/components/host/Initial";
import { dayKey, dayLabel, durationLabel, timeLabel } from "@/lib/ui/format";
import { agreementExtras, getDashboard } from "@/lib/ui/hostData";
import { languageName } from "@/lib/ui/languages";
import { parseRoots } from "@/lib/ui/roots";
import type { HostAgreementView } from "@/lib/views";

export const metadata: Metadata = { title: "Agreed tours" };

export default function AgreedPage() {
  return (
    <>
      <HostTitle>Agreed tours</HostTitle>
      <Suspense fallback={<Lead>Loading…</Lead>}>
        <Agreements />
      </Suspense>
    </>
  );
}

async function Agreements() {
  const { host, agreements } = await getDashboard();
  if (agreements.length === 0) return <Lead>No agreed tours yet. Accepted requests move here.</Lead>;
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

type Extra = { message: string; endsAt: string; meetingPoint: string; place: string };

const duration = (from: string, to: string) => durationLabel(Math.round((Date.parse(to) - Date.parse(from)) / 60_000));

function Agreement({ a, extra }: { a: HostAgreementView; extra?: Extra }) {
  const roots = extra ? parseRoots(extra.message) : null;
  const message = roots ? roots.story : extra?.message;
  const mapQuery = extra && encodeURIComponent(`${extra.meetingPoint}, ${extra.place}`);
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
        <div className="flex flex-wrap items-center justify-between gap-3 border border-line bg-card px-4 py-3">
          <div>
            <span className="text-xs font-bold tracking-wide text-soft uppercase">Meeting point</span>
            <p className="font-bold">{extra.meetingPoint}</p>
            <p className="text-sm text-soft">{extra.place}</p>
          </div>
          <a className="btn-line px-3.5 py-2 text-sm" href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`} target="_blank" rel="noopener noreferrer">
            Open in maps<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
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
        </Link>
        <AgreementActions bookingId={a.id} name={a.touristName} />
      </div>
    </article>
  );
}
