import type { Metadata } from "next";
import { Suspense } from "react";
import { AgreementActions } from "@/components/host/AgreementActions";
import { HostTitle, Lead } from "@/components/host/HostTitle";
import { Initial } from "@/components/host/Initial";
import { dayKey, dayLabel, timeLabel } from "@/lib/ui/format";
import { getDashboard } from "@/lib/ui/hostData";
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
  const { agreements } = await getDashboard();
  if (agreements.length === 0) return <Lead>No agreed tours yet. Accepted requests move here.</Lead>;
  const sorted = agreements.toSorted((a, b) => a.slot.startsAt.localeCompare(b.slot.startsAt));
  const days = Map.groupBy(sorted, (a) => dayKey(a.slot.startsAt));
  const cash = agreements.reduce((sum, a) => sum + a.finalPriceEur, 0);
  const devTools = process.env.DEV_TOOLS === "true";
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
            <Agreement key={a.id} a={a} devTools={devTools} />
          ))}
        </section>
      ))}
    </>
  );
}

function Agreement({ a, devTools }: { a: HostAgreementView; devTools: boolean }) {
  return (
    <article className="grid gap-3 border-b border-edge px-5 py-[18px] last:border-b-0">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <time dateTime={a.slot.startsAt} className="display text-[28px]">
          {timeLabel(a.slot.startsAt)}
        </time>
        <span className="font-semibold text-mute">{a.program.title}</span>
      </div>
      <div className="flex flex-wrap items-center gap-3.5">
        <Initial name={a.touristName} />
        <div className="min-w-0 flex-1">
          <strong className="block text-[19px] leading-tight">{a.touristName}</strong>
          <span className="text-sm font-semibold text-mute">
            {a.guests} {a.guests === 1 ? "person" : "people"}
          </span>
        </div>
        <div className="text-right">
          <b className="display block text-[28px]">€{a.finalPriceEur}</b>
          <span className="text-[13px] font-semibold text-mute">in cash</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-1">
        {a.touristPhone ? (
          <a className="link" href={`tel:${a.touristPhone.replace(/\s/g, "")}`}>
            {a.touristPhone}
          </a>
        ) : (
          <span className="text-mute">No phone given</span>
        )}
        <a className="link break-all" href={`mailto:${a.touristEmail}`}>
          {a.touristEmail}
        </a>
      </div>
      <AgreementActions bookingId={a.id} name={a.touristName} devTools={devTools} />
    </article>
  );
}
