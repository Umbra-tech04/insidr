import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { HostTitle, Lead } from "@/components/host/HostTitle";
import { getDashboard } from "@/lib/ui/hostData";
import { PlanLimit } from "@/components/host/PlanLimit";
import { ToursSkeleton } from "@/components/host/Skeletons";
import { LinkPending } from "@/components/ui/LinkPending";

export const metadata: Metadata = { title: "My tours" };

export default function ToursPage() {
  return (
    <>
      <HostTitle>My tours</HostTitle>
      <Lead>What you offer guests. Each tour has its own times.</Lead>
      <Suspense fallback={<ToursSkeleton />}>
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
            <LinkPending variant="spinner" />
          </Link>
        </div>
      )}
      {d.programs.length === 0 ? (
        <p className="text-soft">No tours yet. A tour is what guests find and ask for.</p>
      ) : (
        <ul className="grid gap-3">
          {d.programs.map((p) => (
            <li key={p.id}>
              <Link
                href={`/host/tours/${p.id}`}
                className="panel relative flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4 hover:border-fg focus-visible:border-fg"
              >
                <div className="min-w-0 flex-1">
                  <strong className="block text-[19px] leading-tight">{p.title}</strong>
                  <span className="text-sm font-semibold text-soft">
                    {p.location.name} · {p.views} views · {p.upcomingSlots.length} upcoming{" "}
                    {p.upcomingSlots.length === 1 ? "time" : "times"}
                  </span>
                </div>
                <b className="display text-2xl">€{p.priceEur}</b>
                <LinkPending variant="bar" />
                <span aria-hidden className="text-xl font-bold">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
