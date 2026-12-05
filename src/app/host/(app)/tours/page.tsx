import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { HostTitle, Lead } from "@/components/host/HostTitle";
import { getDashboard } from "@/lib/ui/hostData";
import { PlanLimit } from "@/components/host/PlanLimit";

export const metadata: Metadata = { title: "My tours" };

export default function ToursPage() {
  return (
    <>
      <HostTitle>My tours</HostTitle>
      <Lead>What you offer guests. Each tour has its own times.</Lead>
      <Suspense fallback={<p className="text-mute">Loading…</p>}>
        <Tours />
      </Suspense>
    </>
  );
}

async function Tours() {
  const d = await getDashboard();
  const { used, max } = d.limits.programs;
  return (
    <>
      {max !== null && used >= max ? (
        <PlanLimit max={max} />
      ) : (
        <div>
          <Link className="btn" href="/host/tours/new">
            New tour
          </Link>
        </div>
      )}
      {d.programs.length === 0 ? (
        <p className="text-mute">No tours yet.</p>
      ) : (
        <ul className="panel">
          {d.programs.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-edge px-5 py-4 last:border-b-0">
              <div className="min-w-0 flex-1">
                <strong className="block text-[19px] leading-tight">{p.title}</strong>
                <span className="text-sm font-semibold text-mute">
                  {p.location.name} · {p.views} views · {p.upcomingSlots.length} upcoming{" "}
                  {p.upcomingSlots.length === 1 ? "time" : "times"}
                </span>
                <span className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  <Link className="link" href={`/programs/${p.id}`}>
                    See it as guests do
                  </Link>
                  <Link className="link" href="/host/times">
                    Add a time
                  </Link>
                </span>
              </div>
              <b className="display text-2xl">€{p.priceEur}</b>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
