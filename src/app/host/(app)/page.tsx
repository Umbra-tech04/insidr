import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Block, blockTitle } from "@/components/host/Block";
import { HostTitle, Lead } from "@/components/host/HostTitle";
import { Initial } from "@/components/host/Initial";
import { LanguageBubble } from "@/components/LanguageBubble";
import { RequestActions } from "@/components/host/RequestActions";
import { RequestsSkeleton } from "@/components/host/Skeletons";
import { LinkPending } from "@/components/ui/LinkPending";
import { dayLabel, timeLabel } from "@/lib/ui/format";
import { getDashboard, requestExtras } from "@/lib/ui/hostData";
import { parseRoots } from "@/lib/ui/roots";
import type { HostRequestView } from "@/lib/views";

export const metadata: Metadata = { title: "Requests" };

export default function RequestsPage() {
  return (
    <>
      <HostTitle>Requests</HostTitle>
      <Suspense fallback={<RequestsSkeleton />}>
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
            <LinkPending variant="spinner" />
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
              <article key={r.id} className="grid gap-5 border-b border-edge px-5 py-6 last:border-b-0">
                <div className="grid gap-3">
                  <div className="flex items-center gap-3.5">
                    <Initial name={r.touristName} />
                    <div>
                      <strong className="display block text-[24px] leading-tight">{r.touristName}</strong>
                      <span className="font-semibold text-soft">{people(r.guests)}</span>
                      {r.guestNoShows > 0 && (
                        <span className="mt-1 block w-fit border border-bad px-2 py-0.5 text-sm font-bold text-bad">
                          Missed {r.guestNoShows} agreed {r.guestNoShows === 1 ? "tour" : "tours"} before
                        </span>
                      )}
                    </div>
                  </div>
                  {roots && (
                    <div className="grid gap-2.5 border-l-[3px] border-amber pl-3.5">
                      <span className="tag w-fit border-acc text-acc">Family village request</span>
                      <p className="text-[22px] leading-tight font-extrabold text-amber">
                        <span className="sr-only">Place: </span>
                        {roots.place}
                      </p>
                      <div className="grid gap-1.5">
                        <span className={blockTitle}>They speak</span>
                        {roots.languages.length > 0 ? (
                          <ul className="flex flex-wrap gap-2">
                            {roots.languages.map((code) => (
                              <LanguageBubble key={code} as="li" code={code} size={80} className="text-xs" />
                            ))}
                          </ul>
                        ) : (
                          <span className="text-soft">Not given</span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                {(roots ? roots.story : r.message) && (
                  <Block title={roots ? "Their story" : "Their message"}>
                    <blockquote className="max-w-[64ch] whitespace-pre-wrap border-l-[3px] border-mute bg-card px-3.5 py-2.5 text-soft">
                      {roots ? roots.story : r.message}
                    </blockquote>
                  </Block>
                )}
                <Block title="The request">
                  <dl className="flex flex-wrap gap-px border border-line bg-line [&>*]:flex-[1_1_150px]">
                    <Fact label="Asked for">{at(slot.startsAt)}</Fact>
                    {roots && <Fact label="Asked through">{program.title}</Fact>}
                    <Fact label="Asked on">
                      {dayLabel(r.createdAt)}, {timeLabel(r.createdAt)}
                    </Fact>
                  </dl>
                </Block>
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
      <dt className={blockTitle}>{label}</dt>
      <dd className="font-semibold">{children}</dd>
    </div>
  );
}

function offerText({ slot, priceEur }: NonNullable<HostRequestView["counterOffer"]>) {
  return [slot && at(slot.startsAt), priceEur !== null && `€${priceEur} in total`].filter(Boolean).join(" for ");
}
