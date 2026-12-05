import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { HostTitle, Lead } from "@/components/host/HostTitle";
import { Initial } from "@/components/host/Initial";
import { RequestActions } from "@/components/host/RequestActions";
import { dayLabel, timeLabel } from "@/lib/ui/format";
import { getDashboard, requestExtras } from "@/lib/ui/hostData";
import { languageName } from "@/lib/ui/languages";
import { parseRoots } from "@/lib/ui/roots";
import type { HostRequestView } from "@/lib/views";

export const metadata: Metadata = { title: "Requests" };

export default function RequestsPage() {
  return (
    <>
      <HostTitle>Requests</HostTitle>
      <Suspense fallback={<Lead>Loading…</Lead>}>
        <Requests />
      </Suspense>
    </>
  );
}

const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;
const at = (iso: string) => `${dayLabel(iso)} at ${timeLabel(iso)}`;

async function Requests() {
  const d = await getDashboard();
  const waiting = d.requests.filter((r) => r.status === "REQUESTED").length;
  const slots = new Map(d.programs.flatMap((p) => p.upcomingSlots.map((s) => [s.id, s] as const)));
  // The service sorts by start time, so grouping by slot keeps the groups in time order.
  const groups = new Map<string, HostRequestView[]>();
  for (const r of d.requests) groups.set(r.slot.id, [...(groups.get(r.slot.id) ?? []), r]);
  // d.host.id is the signed-in host: the dashboard was loaded for the session.
  const extras = await requestExtras(d.host.id, d.requests.map((r) => r.id));

  if (d.requests.length === 0)
    return (
      <>
        <Lead>No requests yet. Guests find you through your tours and times.</Lead>
        <div>
          <Link className="btn-line" href="/host/times">
            Go to My times
          </Link>
        </div>
      </>
    );

  return (
    <>
      <Lead>
        {waiting > 0
          ? `${waiting} ${waiting === 1 ? "request is" : "requests are"} waiting for your answer.`
          : "Nothing is waiting. New requests show up here."}
      </Lead>
      {[...groups.values()].map((requests) => {
        const { slot, program } = requests[0];
        const left = slots.get(slot.id)?.spotsLeft;
        const upcoming = d.programs.find((p) => p.id === program.id)?.upcomingSlots ?? [];
        return (
          <section key={slot.id} className="panel" aria-label={`${program.title}, ${at(slot.startsAt)}`}>
            <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-5 py-3.5">
              <time dateTime={slot.startsAt} className="display text-[34px]">
                {timeLabel(slot.startsAt)}
              </time>
              <div className="min-w-[150px] flex-1">
                <strong className="block leading-tight">{dayLabel(slot.startsAt)}</strong>
                <span className="text-sm font-semibold text-soft">{program.title}</span>
              </div>
              {left !== undefined && (
                <span className="border border-line px-2.5 py-1 text-[13px] font-bold">
                  {left} {left === 1 ? "place" : "places"} left
                </span>
              )}
            </header>
            {requests.length > 1 && (
              <p className="px-5 pt-3 text-sm font-semibold text-soft">{requests.length} requests for this time.</p>
            )}
            {requests.map((r) => {
              const roots = parseRoots(r.message);
              const extra = extras.get(r.id);
              return (
              <article key={r.id} className="grid gap-3 border-b border-edge px-5 py-[18px] last:border-b-0">
                <div className="flex items-center gap-3.5">
                  <Initial name={r.touristName} />
                  <div>
                    <strong className="block text-[19px] leading-tight">{r.touristName}</strong>
                    <span className="text-sm font-semibold text-soft">{people(r.guests)}</span>
                  </div>
                </div>
                {roots ? (
                  <div className="grid gap-2">
                    <span className="tag w-fit border-acc text-acc">Family village request</span>
                    <dl className="grid gap-x-3 gap-y-0.5 sm:grid-cols-[110px_minmax(0,1fr)]">
                      <dt className="text-soft">Place</dt>
                      <dd className="font-bold">{roots.place}</dd>
                      <dt className="text-soft">They speak</dt>
                      <dd>{roots.languages.map(languageName).join(", ") || "Not given"}</dd>
                    </dl>
                    {roots.story && (
                      <blockquote className="max-w-[64ch] whitespace-pre-wrap border-l-[3px] border-mute bg-card px-3.5 py-2.5 text-soft">
                        {roots.story}
                      </blockquote>
                    )}
                  </div>
                ) : (
                  r.message && (
                    <blockquote className="max-w-[64ch] border-l-[3px] border-mute bg-card px-3.5 py-2.5 text-soft">
                      {r.message}
                    </blockquote>
                  )
                )}
                <dl className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-px border border-line bg-line">
                  <Fact label="Asked for">{at(slot.startsAt)}</Fact>
                  {roots && <Fact label="Asked through">{program.title}</Fact>}
                  <Fact label="Asked on">
                    {dayLabel(r.createdAt)}, {timeLabel(r.createdAt)}
                  </Fact>
                </dl>
                <RequestActions
                  bookingId={r.id}
                  name={r.touristName}
                  asked={{ startsAt: slot.startsAt, spotsLeft: left ?? null }}
                  otherTimes={upcoming
                    .filter((s) => s.id !== slot.id && s.spotsLeft >= r.guests)
                    .map((s) => ({ id: s.id, startsAt: s.startsAt, spotsLeft: s.spotsLeft }))}
                  suggested={r.counterOffer && offerText(r.counterOffer)}
                  sentReply={roots && r.status === "COUNTER_OFFERED" ? extra?.hostReply : null}
                  family={roots && extra ? { usualTotal: extra.usualTotal } : null}
                />
              </article>
              );
            })}
          </section>
        );
      })}
    </>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="bg-card px-3 py-2">
      <dt className="text-xs font-bold tracking-wide text-soft uppercase">{label}</dt>
      <dd className="font-semibold">{children}</dd>
    </div>
  );
}

function offerText({ slot, priceEur }: NonNullable<HostRequestView["counterOffer"]>) {
  return [slot && at(slot.startsAt), priceEur !== null && `€${priceEur} in total`].filter(Boolean).join(" for ");
}
